"""
언어 발달 지표 분석 모듈.

현재 구현:
  - MLU-m (형태소 단위 평균 발화 길이)
  - 문장 완성도 % (Rule-based Kiwi + LLM 교차 검증)

추후 구현:
  - 맥락 이해도 (context_understanding_score)
  - 발달 요약 (development_summary)
"""

import asyncio
import logging

from kiwipiepy import Kiwi
from openai import AsyncOpenAI
from pydantic import BaseModel, field_validator

from app.core.config import settings
from app.core.exceptions import LLMException
from app.domains.report_service.prompts import SENTENCE_COMPLETENESS_PROMPT

logger = logging.getLogger(__name__)

_kiwi = Kiwi()
_MLU_CAP: float = 10.0
_CROSS_VALIDATION_THRESHOLD: float = 30.0

_client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


class _SentenceCompletenessResponse(BaseModel):
    sentence_completeness_pct: float

    @field_validator("sentence_completeness_pct")
    @classmethod
    def check_range(cls, v: float) -> float:
        if not (0.0 <= v <= 100.0):
            raise ValueError(f"sentence_completeness_pct 범위 초과: {v}")
        return v


def calculate_mlu_m(utterances: list[str]) -> float:
    """
    한국어 형태소 단위 평균 발화 길이(MLU-m)를 계산합니다.

    eval runner의 compute_development_direct가 직접 호출하므로 유지합니다.

    Args:
        utterances: 아이의 발화 텍스트 리스트.

    Returns:
        MLU-m 값 (0.0 ~ 10.0), 소수점 둘째 자리 반올림.
    """
    valid_utterances = [u for u in utterances if u and u.strip()]
    if not valid_utterances:
        return 0.0

    total_morphemes = sum(
        len(_kiwi.tokenize(utterance)) for utterance in valid_utterances
    )
    return round(min(total_morphemes / len(valid_utterances), _MLU_CAP), 2)


def _compute_rule_metrics(utterances: list[str]) -> tuple[float, float]:
    """
    MLU-m과 Rule 기반 문장 완성도를 하나의 tokenize 루프에서 계산합니다.
    run_in_executor로 스레드풀에서 실행되는 동기 함수입니다.

    유효 발화 기준: 공백 제거 후 길이 2 이상.

    Returns:
        (mlu_score, rule_sentence_completeness_pct) 튜플.
    """
    valid = [u for u in utterances if u and len(u.strip()) >= 2]
    if not valid:
        return 0.0, 0.0

    total_morphemes = 0
    predicate_count = 0
    for utt in valid:
        tokens = _kiwi.tokenize(utt)
        total_morphemes += len(tokens)
        if any(t.tag.startswith("V") for t in tokens):
            predicate_count += 1

    mlu = round(min(total_morphemes / len(valid), _MLU_CAP), 2)
    rule_pct = (predicate_count / len(valid)) * 100
    return mlu, rule_pct


async def _call_sentence_completeness_llm(utterances: list[str]) -> float:
    """
    아이 발화 목록을 LLM으로 평가해 문장 완성도 %를 반환합니다.

    Returns:
        sentence_completeness_pct (0.0 ~ 100.0).

    Raises:
        LLMException: LLM 호출 또는 파싱 실패 시.
        ValueError: 반환값이 유효 범위(0~100)를 벗어날 시.
    """
    utterances_text = "\n".join(f"- {u}" for u in utterances if u and len(u.strip()) >= 2)
    prompt = SENTENCE_COMPLETENESS_PROMPT.format(utterances_text=utterances_text)

    try:
        response = await _client.chat.completions.create(
            model=settings.gms_model,
            messages=[{"role": "user", "content": prompt}],
            max_completion_tokens=1000,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content or ""
        content = content.strip()

        try:
            parsed = _SentenceCompletenessResponse.model_validate_json(content)
        except Exception:
            logger.error(f"Sentence completeness parse error | raw: {content[:200]}")
            raise LLMException(
                message="문장 완성도 LLM 응답 파싱 실패.",
                data={"raw": content[:200]},
            )
        return parsed.sentence_completeness_pct

    except (LLMException, ValueError):
        raise
    except Exception as e:
        logger.exception(f"Sentence completeness LLM error: {e}")
        raise LLMException(
            message="문장 완성도 LLM 호출 중 오류가 발생했습니다.",
            data={"detail": str(e)},
        )


def _apply_cross_validation_and_weight(rule_pct: float, llm_pct: float) -> float:
    """
    교차 검증 없이 가중 평균만 계산합니다.
    재호출 여부는 orchestration 함수에서 결정합니다.
    """
    final = rule_pct * 0.4 + llm_pct * 0.6
    return min(round(final, 1), 100.0)


async def analyze_development_status(utterances: list[str]) -> dict:
    """
    MLU-m과 문장 완성도를 병렬 계산합니다.

    Rule(Kiwi) + LLM 교차 검증 후 가중 평균으로 최종값을 산출합니다.
    맥락 이해도와 발달 요약은 추후 브랜치에서 추가됩니다.

    Args:
        utterances: 아이의 발화 텍스트 리스트.

    Returns:
        {"mlu_score": float, "sentence_completeness_pct": float}
    """
    loop = asyncio.get_running_loop()

    rule_result, llm_result = await asyncio.gather(
        loop.run_in_executor(None, _compute_rule_metrics, utterances),
        _call_sentence_completeness_llm(utterances),
        return_exceptions=True,
    )

    if isinstance(rule_result, BaseException):
        raise rule_result

    mlu, rule_pct = rule_result

    if isinstance(llm_result, BaseException):
        raw = getattr(llm_result, "data", {}).get("raw", "") if hasattr(llm_result, "data") else ""
        logger.warning(f"문장 완성도 LLM 호출 실패, sentence_completeness_pct 생략: {llm_result} | raw: {raw!r}")
        return {"mlu_score": mlu, "sentence_completeness_pct": None}

    llm_pct = llm_result

    if abs(rule_pct - llm_pct) >= _CROSS_VALIDATION_THRESHOLD:
        logger.warning(
            f"문장 완성도 교차 검증 차이 큼 (rule={rule_pct:.1f}, llm={llm_pct:.1f}), LLM 재호출"
        )
        try:
            llm_pct_retry = await _call_sentence_completeness_llm(utterances)
            if abs(rule_pct - llm_pct_retry) >= _CROSS_VALIDATION_THRESHOLD:
                logger.warning(
                    f"재호출 후에도 차이 큼 (rule={rule_pct:.1f}, llm1={llm_pct:.1f}, llm2={llm_pct_retry:.1f}), LLM 두 결과 평균 사용"
                )
                llm_pct = (llm_pct + llm_pct_retry) / 2
            else:
                llm_pct = llm_pct_retry
        except (LLMException, ValueError):
            logger.warning("재호출 실패, 첫 번째 LLM 결과 유지")
            pass

    sentence_completeness_pct = _apply_cross_validation_and_weight(rule_pct, llm_pct)

    return {
        "mlu_score": mlu,
        "sentence_completeness_pct": sentence_completeness_pct,
    }

# TODO: 문맥 이해도 계산 구현
# TODO: 발달 요약 구현