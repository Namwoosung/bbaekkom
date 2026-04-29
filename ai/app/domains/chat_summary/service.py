import json
import logging
import re
from typing import Any, Dict, List

from openai import AsyncOpenAI

from app.core.config import settings
from app.core.exceptions import LLMException, ValidationException
from app.domains.chat_summary.prompts import (
    SYSTEM_CHAT_CHUNK_SUMMARY_PROMPT,
    SYSTEM_CHAT_FINAL_SUMMARY_PROMPT,
    SYSTEM_CHAT_SUMMARY_PROMPT,
)
from app.domains.chat_summary.schemas import (
    ChatSummaryData,
    ChatSummaryMessage,
    ChatSummaryRequest,
    ChatSummaryResponse,
)

logger = logging.getLogger(__name__)

MAX_SUMMARY_CHUNK_CHARS = 6000
DEFAULT_OBJECT_NAME = "알 수 없는 사물"
DEFAULT_SPEAKING_STYLE = "부드럽고 짧게 말해요"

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

    try:
        chunks = _split_messages_by_chunk_size(request.messages)
        if len(chunks) == 1:
            conversation_summary = await _summarize_messages(
                request=request,
                messages=chunks[0],
                prompt_template=SYSTEM_CHAT_SUMMARY_PROMPT,
                user_content=_format_summary_messages(request.chat_session_id, chunks[0]),
            )
        else:
            chunk_summaries = []
            for index, chunk in enumerate(chunks, start=1):
                chunk_summary = await _summarize_messages(
                    request=request,
                    messages=chunk,
                    prompt_template=SYSTEM_CHAT_CHUNK_SUMMARY_PROMPT,
                    user_content=_format_chunk_summary_messages(request.chat_session_id, index, len(chunks), chunk),
                )
                chunk_summaries.append(chunk_summary)

            conversation_summary = await _summarize_messages(
                request=request,
                messages=[],
                prompt_template=SYSTEM_CHAT_FINAL_SUMMARY_PROMPT,
                user_content=_format_final_summary_messages(request.chat_session_id, chunk_summaries),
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


async def _summarize_messages(
        request: ChatSummaryRequest,
        messages: List[ChatSummaryMessage],
        prompt_template: str,
        user_content: str) -> str:

    system_prompt = prompt_template.format(
        character_name=request.character.character_name,
        object_name=_resolve_optional_text(request.character.object_name, DEFAULT_OBJECT_NAME),
        personality=request.character.personality,
        speaking_style=_resolve_optional_text(request.character.speaking_style, DEFAULT_SPEAKING_STYLE),
    )

    response = await client.chat.completions.create(
        model=settings.gms_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content},
        ],
        max_completion_tokens=800,
    )

    llm_content = response.choices[0].message.content
    llm_content = llm_content.strip() if llm_content else ""

    if not llm_content:
        raise LLMException(
            message="대화 요약 응답이 비어있습니다.",
            data={
                "finish_reason": response.choices[0].finish_reason,
                "message_count": len(messages),
            },
        )

    summary_json = _parse_llm_json(llm_content)
    conversation_summary = str(summary_json.get("conversation_summary", "")).strip()
    if not conversation_summary:
        raise LLMException(
            message="대화 요약 결과가 비어있습니다.",
            data={"raw_content": llm_content},
        )

    return conversation_summary


def _split_messages_by_chunk_size(messages: List[ChatSummaryMessage]) -> List[List[ChatSummaryMessage]]:
    chunks: List[List[ChatSummaryMessage]] = []
    current_chunk: List[ChatSummaryMessage] = []
    current_length = 0

    for message in messages:
        message_length = len(_format_message_line(message))
        if current_chunk and current_length + message_length > MAX_SUMMARY_CHUNK_CHARS:
            chunks.append(current_chunk)
            current_chunk = []
            current_length = 0

        current_chunk.append(message)
        current_length += message_length

    if current_chunk:
        chunks.append(current_chunk)

    return chunks


def _format_summary_messages(chat_session_id: str, messages: List[ChatSummaryMessage]) -> str:
    lines = [
        f"요약 대상 대화 세션 ID: {chat_session_id}",
        "아래 대화 메시지를 시간 순서대로 읽고 보호자용 요약을 생성해줘.",
        "",
        "## 대화 메시지",
    ]
    lines.extend(_format_message_line(message) for message in messages)
    return "\n".join(lines)


def _format_chunk_summary_messages(
        chat_session_id: str,
        chunk_index: int,
        total_chunks: int,
        messages: List[ChatSummaryMessage]) -> str:

    lines = [
        f"요약 대상 대화 세션 ID: {chat_session_id}",
        f"대화 구간: {chunk_index}/{total_chunks}",
        "아래는 긴 대화 중 일부 구간이야. 이 구간만 부분 요약해줘.",
        "",
        "## 대화 메시지",
    ]
    lines.extend(_format_message_line(message) for message in messages)
    return "\n".join(lines)


def _format_final_summary_messages(chat_session_id: str, chunk_summaries: List[str]) -> str:
    lines = [
        f"요약 대상 대화 세션 ID: {chat_session_id}",
        "아래는 긴 대화를 구간별로 요약한 내용이야. 이를 종합해 최종 보호자용 요약을 작성해줘.",
        "",
        "## 구간별 부분 요약",
    ]

    for index, summary in enumerate(chunk_summaries, start=1):
        lines.append(f"{index}. {summary}")

    return "\n".join(lines)


def _format_message_line(message: ChatSummaryMessage) -> str:
    role = "아이" if message.sender_type == "USER" else "캐릭터"
    interrupted_note = " (아이가 이전 응답 중 새로 이어서 말한 발화)" if message.is_interrupted else ""
    return f"- [{message.created_at.isoformat()}] {role}{interrupted_note}: {message.content}"


def _resolve_optional_text(value: str | None, default_value: str) -> str:
    if value is None or value.strip() == "":
        return default_value
    return value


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
