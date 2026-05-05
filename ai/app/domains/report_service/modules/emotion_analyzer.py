import logging

from openai import AsyncOpenAI
from pydantic import BaseModel, field_validator

from app.core.config import settings
from app.core.exceptions import LLMException
from app.domains.report_service.prompts import EMOTION_ANALYSIS_PROMPT

logger = logging.getLogger(__name__)

EMOTION_LABELS: list[str] = [
    "행복함", "자랑스러움", "신남",
    "평온함", "만족스러움", "감사함",
    "화남", "불안함", "무서움",
    "슬픔", "피곤함", "실망스러움",
    "호기심", "당황함", "지루함",
]

_client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


class _EmotionLLMResponse(BaseModel):
    """LLM 응답 파싱 및 검증용 내부 모델."""
    emotion_scores: dict[str, float]
    summary_comment: str

    @field_validator("emotion_scores")
    @classmethod
    def validate_emotion_scores(cls, v: dict[str, float]) -> dict[str, float]:
        missing = [label for label in EMOTION_LABELS if label not in v]
        if missing:
            raise ValueError(f"누락된 감정 항목: {missing}")
        for name, score in v.items():
            if not (0.0 <= score <= 1.0):
                raise ValueError(f"감정 점수 범위 초과: {name}={score}")
        return v


class TopEmotion(BaseModel):
    emotion_name: str
    score: float  # 정규화 비율 (0.00 ~ 1.00, 상위 3개 합계 = 1.0)


class EmotionScores(BaseModel):
    emotion_scores: list[TopEmotion]  # 상위 3개 감정 + 백분율
    emotion_summary: str              # LLM 코멘트


def _format_conversation(conversation: list[dict]) -> str:
    lines = []
    for turn in conversation:
        role = "아이" if turn["role"] == "child" else "AI"
        lines.append(f"{role}: {turn['message']}")
    return "\n".join(lines)


async def _call_llm_analysis(conversation: list[dict]) -> _EmotionLLMResponse:
    """전체 대화를 단일 LLM 호출로 감정 점수와 요약을 동시에 평가한다."""
    conversation_text = _format_conversation(conversation)
    prompt = EMOTION_ANALYSIS_PROMPT.format(conversation_text=conversation_text)

    try:
        response = await _client.chat.completions.create(
            model=settings.gms_model,
            messages=[{"role": "user", "content": prompt}],
            max_completion_tokens=2000,
            response_format={"type": "json_object"},
        )
        content = (response.choices[0].message.content or "").strip()

        try:
            parsed = _EmotionLLMResponse.model_validate_json(content)
        except Exception:
            logger.error(f"Emotion LLM parse error | raw: {content[:200]}")
            raise LLMException(
                message="감정 분석 LLM 응답 파싱 실패.",
                data={"raw": content[:200]},
            )
        return parsed

    except (LLMException, ValueError):
        raise
    except Exception as e:
        logger.exception(f"Emotion LLM error: {e}")
        raise LLMException(
            message="감정 분석 LLM 호출 중 오류가 발생했습니다.",
            data={"detail": str(e)},
        )


def _postprocess(llm_response: _EmotionLLMResponse) -> EmotionScores:
    """
    Step 1: 범위 검증은 _EmotionLLMResponse validator에서 처리됨.
    Step 2: 점수 내림차순 정렬 후 상위 3개 추출.
    Step 3: 상위 3개 합산 기준 정규화 (합계 1.0, 소수점 2자리).
    Step 4: 부동소수점 오차로 합계가 1.0이 아닐 경우 1위 감정에 보정.
    """
    sorted_emotions = sorted(
        llm_response.emotion_scores.items(),
        key=lambda x: x[1],
        reverse=True,
    )
    top3_names = [name for name, _ in sorted_emotions[:3]]
    top3_scores = [score for _, score in sorted_emotions[:3]]

    total = sum(top3_scores)
    if total == 0.0:
        normalized = [round(1.0 / 3, 2)] * 3
    else:
        normalized = [round(s / total, 2) for s in top3_scores]

    # 부동소수점 오차 보정: 합계가 1.0이 되도록 1위 감정에 차이를 더함
    diff = round(1.0 - sum(normalized), 2)
    normalized[0] = round(normalized[0] + diff, 2)

    return EmotionScores(
        emotion_scores=[
            TopEmotion(emotion_name=name, score=ratio)
            for name, ratio in zip(top3_names, normalized)
        ],
        emotion_summary=llm_response.summary_comment,
    )


async def analyze_emotion_state(conversation: list[dict]) -> EmotionScores:
    """
    전체 대화를 분석하여 상위 3개 감정(백분율)과 요약 코멘트를 반환한다.

    Args:
        conversation: 전체 대화 [{"role": "child"|"ai", "message": str}, ...]

    Returns:
        EmotionScores
    """
    llm_response = await _call_llm_analysis(conversation)
    return _postprocess(llm_response)
