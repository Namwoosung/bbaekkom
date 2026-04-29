import json
import logging
import re
from typing import Any, Dict

from openai import AsyncOpenAI

from app.core.config import settings
from app.core.exceptions import LLMException, ValidationException
from app.domains.chat_summary.prompts import SYSTEM_CHAT_SUMMARY_PROMPT
from app.domains.chat_summary.schemas import ChatSummaryData, ChatSummaryRequest, ChatSummaryResponse

logger = logging.getLogger(__name__)

client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


async def summarize_chat_session(request: ChatSummaryRequest) -> ChatSummaryResponse:
    """
    종료된 대화 세션의 전체 메시지를 보호자용 요약으로 변환합니다.
    """
    if not request.messages:
        raise ValidationException(message="요약할 대화 메시지가 필요합니다.")

    system_prompt = SYSTEM_CHAT_SUMMARY_PROMPT.format(
        character_name=request.character.character_name,
        object_name=request.character.object_name,
        personality=request.character.personality,
        speaking_style=request.character.speaking_style,
    )
    conversation_text = _format_summary_messages(request)

    try:
        response = await client.chat.completions.create(
            model=settings.gms_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": conversation_text},
            ],
            max_completion_tokens=800,
        )

        llm_content = response.choices[0].message.content
        llm_content = llm_content.strip() if llm_content else ""

        if not llm_content:
            raise LLMException(
                message="대화 요약 응답이 비어있습니다.",
                data={"finish_reason": response.choices[0].finish_reason},
            )

        summary_json = _parse_llm_json(llm_content)
        conversation_summary = str(summary_json.get("conversation_summary", "")).strip()
        if not conversation_summary:
            raise LLMException(
                message="대화 요약 결과가 비어있습니다.",
                data={"raw_content": llm_content},
            )

        return _build_chat_summary_response(conversation_summary)

    except LLMException:
        raise
    except Exception as exc:
        logger.exception("Chat summary service error: %s", str(exc))
        raise LLMException(
            message="대화 요약 생성 중 오류가 발생했습니다.",
            data={"detail": str(exc)},
        ) from exc


def _build_chat_summary_response(conversation_summary: str) -> ChatSummaryResponse:
    return ChatSummaryResponse(
        status=200,
        message="대화 요약 생성 성공",
        data=ChatSummaryData(conversationSummary=conversation_summary),
    )


def _format_summary_messages(request: ChatSummaryRequest) -> str:
    lines = [
        f"요약 대상 대화 세션 ID: {request.chat_session_id}",
        "아래 대화 메시지를 시간 순서대로 읽고 보호자용 요약을 생성해줘.",
        "",
        "## 대화 메시지",
    ]

    for message in request.messages:
        role = "아이" if message.sender_type == "USER" else "캐릭터"
        interrupted_note = " (아이가 이전 응답 중 새로 이어서 말한 발화)" if message.is_interrupted else ""
        lines.append(f"- [{message.created_at.isoformat()}] {role}{interrupted_note}: {message.content}")

    return "\n".join(lines)


def _parse_llm_json(content: str) -> Dict[str, Any]:
    json_match = re.search(r"\{.*\}", content, re.DOTALL)
    try:
        if json_match:
            return json.loads(json_match.group())
        return json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("Chat summary JSON decode error: %s | Raw Content: %s", str(exc), content)
        raise LLMException(
            message="대화 요약 응답을 JSON으로 파싱할 수 없습니다.",
            data={"raw_content": content, "error": str(exc)},
        ) from exc
