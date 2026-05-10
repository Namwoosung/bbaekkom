"""
언어 발달 지표 분석 모듈.

현재 
  - Rule-based 발화 전처리 (괄호 제거, 간투어 제외 등)
  - LLM 발화 전처리 (자발화 분석 기준 적용, temperature=0)
  - MLU-m (형태소 단위 평균 발화 길이) - Kiwi, 소수점 2자리
  - MLU 또래 평균 (mlu_peer_avg_score) - 연령별 고정 테이블
  - 문장 완성도 % - LLM
  - 맥락 이해도 % - LLM
  - 발달 요약 - LLM
"""

import asyncio
import json
import logging
import re
from datetime import date

from kiwipiepy import Kiwi
from openai import AsyncOpenAI
from pydantic import BaseModel, field_validator

from app.core.config import settings
from app.core.exceptions import LLMException
from app.domains.report_service.prompts import DEVELOPMENT_ANALYSIS_PROMPT, UTTERANCE_FILTER_PROMPT

logger = logging.getLogger(__name__)

_kiwi = Kiwi()
_MLU_CAP: float = 10.0
# SF: 마침표/물음표/느낌표, SP: 쉼표/콜론, SS: 따옴표/괄호, SE: 줄임표, SO: 붙임표, SW: 기타 기호
_PUNCTUATION_TAGS: frozenset[str] = frozenset({"SF", "SP", "SS", "SE", "SO", "SW"})
_FILLER_WORDS: frozenset[str] = frozenset({"있잖아", "음", "어", "아", "오", "그"})
_MLU_NORMS: list[tuple[tuple[int, int], float]] = [
    ((24, 29), 3.13),
    ((30, 35), 4.35),
    ((36, 41), 5.02),
    ((42, 47), 5.70),
    ((48, 53), 6.53),
    ((54, 59), 7.76),
    ((60, 65), 8.11),
    ((66, 71), 9.09),
]

_client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


class _DevelopmentLLMResponse(BaseModel):
    sentence_completeness_pct: float
    context_understanding_score: float
    development_summary: str

    @field_validator("sentence_completeness_pct")
    @classmethod
    def check_sentence_completeness_range(cls, v: float) -> float:
        if not (0.0 <= v <= 100.0):
            raise ValueError(f"sentence_completeness_pct 범위 초과: {v}")
        return v

    @field_validator("context_understanding_score")
    @classmethod
    def check_context_understanding_range(cls, v: float) -> float:
        if not (0.0 <= v <= 5.0):
            raise ValueError(f"context_understanding_score 범위 초과: {v}")
        return v


class DevelopmentStatusResult(BaseModel):
    mlu_score: float
    mlu_peer_avg_score: float | None
    sentence_completeness_pct: float
    context_understanding_score: float
    development_summary: str


def _calc_age_months(birth_date: date) -> int:
    today = date.today()
    return (today.year - birth_date.year) * 12 + (today.month - birth_date.month)


def _get_mlu_peer_avg(birth_date: date) -> float | None:
    age_months = _calc_age_months(birth_date)
    if age_months < 24:
        return None
    if age_months >= 72:
        return 10.0
    for (start, end), avg in _MLU_NORMS:
        if start <= age_months <= end:
            return avg
    return None


def _extract_utterances(conversation: list[dict]) -> list[str]:
    return [turn["message"] for turn in conversation if turn["role"] == "child"]


def _format_conversation(conversation: list[dict]) -> str:
    lines = []
    for turn in conversation:
        role = "아이" if turn["role"] == "child" else "AI"
        lines.append(f"{role}: {turn['message']}")
    return "\n".join(lines)


def _rule_preprocess(utterances: list[str]) -> list[str]:
    """Rule-based 전처리 (a~e 순서 적용)."""
    seen: set[str] = set()
    result: list[str] = []
    for utt in utterances:
        # a. 괄호 안 내용 제거
        cleaned = re.sub(r"\([^)]*\)", "", utt).strip()
        # b. 불명료한 발화 제외 (원본 기준)
        if re.fullmatch(r"\(\*+\)", utt.strip()):
            continue
        # c. 간투어만으로 이루어진 발화 제외
        words = set(cleaned.split())
        if words and words.issubset(_FILLER_WORDS):
            continue
        # d. 길이 2 미만 제외
        if len(cleaned) < 2:
            continue
        # e. 중복 제거 (첫 번째 유지)
        if cleaned in seen:
            continue
        seen.add(cleaned)
        result.append(cleaned)
    return result


def _compute_mlu(utterances: list[str]) -> float:
    """Kiwi MLU-m 계산. 동기 함수 — run_in_executor에서 실행."""
    if not utterances:
        return 0.0
    total_morphemes = 0
    for utt in utterances:
        tokens = _kiwi.tokenize(utt)
        content_tokens = [t for t in tokens if t.tag not in _PUNCTUATION_TAGS]
        total_morphemes += len(content_tokens)
    return round(min(total_morphemes / len(utterances), _MLU_CAP), 2)


async def _llm_filter_utterances(utterances: list[str]) -> list[str]:
    """LLM으로 유효 발화 선정 (자발화 분석 기준). 실패 시 입력 그대로 반환."""
    if not utterances:
        return []

    utterances_text = "\n".join(f"{i + 1}. {u}" for i, u in enumerate(utterances))
    prompt = UTTERANCE_FILTER_PROMPT.format(
        total=len(utterances),
        utterances_text=utterances_text,
    )

    try:
        response = await _client.chat.completions.create(
            model=settings.gms_model,
            messages=[{"role": "user", "content": prompt}],
            max_completion_tokens=2000,
            temperature=0,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content or ""
        parsed = json.loads(content.strip())
        filtered = parsed.get("valid_utterances")
        if isinstance(filtered, list) and filtered:
            return filtered
        return utterances
    except Exception as e:
        logger.warning(f"발화 필터링 LLM 실패, rule 결과 사용: {e}")
        return utterances


async def _call_development_llm(conversation: list[dict]) -> _DevelopmentLLMResponse:
    conversation_text = _format_conversation(conversation)
    prompt = DEVELOPMENT_ANALYSIS_PROMPT.format(conversation_text=conversation_text)

    try:
        response = await _client.chat.completions.create(
            model=settings.gms_model,
            messages=[{"role": "user", "content": prompt}],
            max_completion_tokens=3000,
            temperature=0,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content or ""
        try:
            parsed = _DevelopmentLLMResponse.model_validate_json(content.strip())
        except Exception:
            logger.error(f"Development LLM parse error | raw: {content[:200]}")
            raise LLMException(
                message="언어 발달 LLM 응답 파싱 실패.",
                data={"raw": content[:200]},
            )
        return parsed

    except (LLMException, ValueError):
        raise
    except Exception as e:
        logger.exception(f"Development LLM error: {e}")
        raise LLMException(
            message="언어 발달 LLM 호출 중 오류가 발생했습니다.",
            data={"detail": str(e)},
        )


async def analyze_development_status(
    conversation: list[dict],
    birth_date: date,
) -> DevelopmentStatusResult:
    """
    전체 대화를 분석하여 언어 발달 지표를 반환합니다.

    Args:
        conversation: 전체 대화 [{"role": "child"|"ai", "message": str}, ...]
        birth_date: 아이 생년월일 (또래 평균 MLU 계산에 사용)

    Returns:
        DevelopmentStatusResult
    """
    utterances = _extract_utterances(conversation)
    rule_filtered = _rule_preprocess(utterances)

    # LLM 발화 필터링 + LLM 발달 분석 병렬 실행
    llm_filter_result, llm_dev_result = await asyncio.gather(
        _llm_filter_utterances(rule_filtered),
        _call_development_llm(conversation),
        return_exceptions=True,
    )

    if isinstance(llm_dev_result, BaseException):
        raise llm_dev_result

    if isinstance(llm_filter_result, BaseException):
        logger.warning(f"발화 필터링 실패, rule 결과 사용: {llm_filter_result}")
        valid_utterances = rule_filtered
    else:
        valid_utterances = llm_filter_result

    loop = asyncio.get_running_loop()
    mlu_score = await loop.run_in_executor(None, _compute_mlu, valid_utterances)

    return DevelopmentStatusResult(
        mlu_score=mlu_score,
        mlu_peer_avg_score=_get_mlu_peer_avg(birth_date),
        sentence_completeness_pct=round(llm_dev_result.sentence_completeness_pct, 1),
        context_understanding_score=round(llm_dev_result.context_understanding_score, 1),
        development_summary=llm_dev_result.development_summary,
    ) mlu_score=mlu,
        sentence_completeness_pct=sentence_completeness_pct,
        context_understanding_score=context_understanding_score,
        development_summary=llm_result.development_summary,
    )
