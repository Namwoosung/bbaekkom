"""
LLM 기반 육아 가이드 생성 모듈.

주간 대화 기록을 분석하여 부모용 육아 가이드(ParentingRecommendation)를 생성한다.
"""

import json
import logging
import re
import time
from datetime import date
from typing import List

from openai import AsyncOpenAI

from app.core.config import settings
from app.core.exceptions import LLMException
from app.domains.report_service.prompts import SYSTEM_REPORT_PROMPT
from app.domains.report_service.schemas import (
    ChatSession,
    GuideContent,
    GuideStep,
    ParentingGuide,
    ParentingRecommendation,
    ReportMetrics,
    ReportRequest,
)

logger = logging.getLogger(__name__)

client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


def _compute_age_description(birth_date: date, today: date) -> str:
    years = today.year - birth_date.year
    months = today.month - birth_date.month
    if today.day < birth_date.day:
        months -= 1
    if months < 0:
        years -= 1
        months += 12
    return f"만 {years}세 {months}개월"


def _build_chat_history_text(chat_history: List[ChatSession]) -> str:
    lines = []
    for i, session in enumerate(chat_history, start=1):
        start = session.start_at.strftime("%Y-%m-%d %H:%M")
        end = session.end_at.strftime("%Y-%m-%d %H:%M") if session.end_at else "진행 중"
        lines.append(f"[세션 {i}] {start} ~ {end}")
        if session.character_info.hidden_prompt:
            lines.append(f"  캐릭터 지침: {session.character_info.hidden_prompt}")
        for msg in session.messages:
            role = "아이" if msg.sender_type == "USER" else "캐릭터"
            lines.append(f"  {role}: {msg.content}")
        lines.append("")
    return "\n".join(lines).strip()


async def generate_guide(
    request: ReportRequest,
) -> tuple[ParentingRecommendation, ReportMetrics]:
    """
    주간 대화 기록을 LLM으로 분석해 육아 가이드와 응답 메트릭을 반환합니다.

    Args:
        request: 프로필 정보와 주간 대화 기록이 담긴 요청 객체.

    Returns:
        (ParentingRecommendation, ReportMetrics) 튜플.
    """
    start_time = time.time()

    today = date.today()
    age_description = _compute_age_description(request.birth_date, today)
    chat_history_text = _build_chat_history_text(request.chat_history)

    all_dates = [s.start_at.date() for s in request.chat_history]
    period_start = min(all_dates).isoformat()
    period_end = max(all_dates).isoformat()

    formatted_prompt = SYSTEM_REPORT_PROMPT.format(
        child_name=request.name,
        birth_date=request.birth_date.isoformat(),
        current_date=today.isoformat(),
        age_description=age_description,
        development_level=request.development_level,
        period_start=period_start,
        period_end=period_end,
        chat_history_text=chat_history_text,
    )

    try:
        response = await client.chat.completions.create(
            model=settings.gms_model,
            messages=[{"role": "user", "content": formatted_prompt}],
            max_completion_tokens=4000,
        )

        end_time = time.time()
        latency_ms = int((end_time - start_time) * 1000)

        llm_content = response.choices[0].message.content
        if not llm_content or not llm_content.strip():
            raise LLMException(
                message="LLM 응답이 비어있습니다.",
                data={"finish_reason": response.choices[0].finish_reason},
            )
        llm_content = llm_content.strip()

        llm_json = {}
        json_match = re.search(r"\{.*\}", llm_content, re.DOTALL)
        try:
            if json_match:
                llm_json = json.loads(json_match.group())
            else:
                llm_json = json.loads(llm_content)
        except json.JSONDecodeError as e:
            logger.error(f"JSON Decode Error: {str(e)} | Raw: {llm_content[:500]}")
            raise LLMException(
                message="LLM 응답을 JSON으로 파싱할 수 없습니다.",
                data={"raw_content": llm_content[:500], "error": str(e)},
            )

        guides = []
        for g in llm_json.get("parenting_guides", []):
            raw_content = g["content"]
            if isinstance(raw_content, dict):
                steps = [GuideStep(**s) for s in raw_content.get("guides", [])]
                content = GuideContent(
                    observation=raw_content.get("observation", ""),
                    guides=steps,
                )
            else:
                content = GuideContent(observation=str(raw_content), guides=[])
            guides.append(ParentingGuide(category=g["category"], content=content))

        parenting_recommendation = ParentingRecommendation(
            parenting_guides=guides,
            parenting_recommendation_summary=llm_json.get(
                "parenting_recommendation_summary", ""
            ),
        )
        metrics = ReportMetrics(
            latency_ms=latency_ms,
            prompt_tokens=response.usage.prompt_tokens,
            completion_tokens=response.usage.completion_tokens,
            model=settings.gms_model,
        )

        return parenting_recommendation, metrics

    except LLMException:
        raise
    except Exception as e:
        logger.exception(f"Guide Generator Error: {str(e)}")
        raise LLMException(
            message="육아 가이드 생성 중 알 수 없는 오류가 발생했습니다.",
            data={"detail": str(e)},
        )
