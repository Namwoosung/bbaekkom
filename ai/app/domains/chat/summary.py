import json
import logging
import re
from typing import Any

from openai import AsyncOpenAI

from app.core.config import settings
from app.core.exceptions import ChatSummaryGenerationException
from app.domains.chat.prompts import (
    SYSTEM_CHAT_CHUNK_SUMMARY_PROMPT,
    SYSTEM_CHAT_FINAL_SUMMARY_PROMPT,
    SYSTEM_CHAT_SUMMARY_PROMPT,
)
from app.domains.chat.schemas import ChatSessionContext, SenderType, StoredChatMessage

logger = logging.getLogger(__name__)

MAX_SUMMARY_CHUNK_CHARS = 6000
DEFAULT_OBJECT_NAME = "알 수 없는 사물"
DEFAULT_PERSONALITY = "다정함"
DEFAULT_SPEAKING_STYLE = "부드럽고 짧게 말해요"

client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


async def generate_conversation_summary(
    chat_session_id: int,
    context: ChatSessionContext,
    messages: list[StoredChatMessage],
) -> str:
    try:
        chunks = _split_messages_by_chunk_size(messages)
        if len(chunks) == 1:
            return await _summarize_messages(
                context=context,
                messages=chunks[0],
                prompt_template=SYSTEM_CHAT_SUMMARY_PROMPT,
                user_content=_format_summary_messages(chat_session_id, chunks[0]),
            )

        chunk_summaries = []
        for index, chunk in enumerate(chunks, start=1):
            chunk_summary = await _summarize_messages(
                context=context,
                messages=chunk,
                prompt_template=SYSTEM_CHAT_CHUNK_SUMMARY_PROMPT,
                user_content=_format_chunk_summary_messages(
                    chat_session_id=chat_session_id,
                    chunk_index=index,
                    total_chunks=len(chunks),
                    messages=chunk,
                ),
            )
            chunk_summaries.append(chunk_summary)

        return await _summarize_messages(
            context=context,
            messages=[],
            prompt_template=SYSTEM_CHAT_FINAL_SUMMARY_PROMPT,
            user_content=_format_final_summary_messages(chat_session_id, chunk_summaries),
        )
    except ChatSummaryGenerationException:
        raise
    except Exception as exc:
        logger.exception("Chat message summary generation failed: %s", str(exc))
        raise ChatSummaryGenerationException(data={"detail": str(exc)}) from exc


async def _summarize_messages(
    context: ChatSessionContext,
    messages: list[StoredChatMessage],
    prompt_template: str,
    user_content: str,
) -> str:
    system_prompt = prompt_template.format(
        character_name=_resolve_optional_text(
            context.character.character_name,
            context.character.object_name or DEFAULT_OBJECT_NAME,
        ),
        object_name=_resolve_optional_text(context.character.object_name, DEFAULT_OBJECT_NAME),
        personality=_resolve_optional_text(
            context.character.personality.personality_name,
            DEFAULT_PERSONALITY,
        ),
        speaking_style=_resolve_optional_text(
            context.character.speaking_style,
            DEFAULT_SPEAKING_STYLE,
        ),
    )

    try:
        response = await client.chat.completions.create(
            model=settings.gms_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content},
            ],
            max_completion_tokens=800,
        )
    except Exception as exc:
        logger.exception("Chat summary LLM call failed: %s", str(exc))
        raise ChatSummaryGenerationException(data={"detail": str(exc)}) from exc

    llm_content = response.choices[0].message.content
    llm_content = llm_content.strip() if llm_content else ""
    logger.info(
        "Chat summary LLM raw response - messageCount=%s finishReason=%s content=%s",
        len(messages),
        response.choices[0].finish_reason,
        llm_content,
    )
    if not llm_content:
        raise ChatSummaryGenerationException(
            message="대화 요약 응답이 비어있습니다.",
            data={
                "finish_reason": response.choices[0].finish_reason,
                "message_count": len(messages),
            },
        )

    summary_json = _parse_llm_json(llm_content)
    conversation_summary = str(summary_json.get("conversation_summary", "")).strip()
    logger.info(
        "Chat summary parsed response - keys=%s summaryLength=%s",
        list(summary_json.keys()),
        len(conversation_summary),
    )
    if not conversation_summary:
        raise ChatSummaryGenerationException(
            message="대화 요약 결과가 비어있습니다.",
            data={"raw_content": llm_content},
        )

    return conversation_summary


def _split_messages_by_chunk_size(
    messages: list[StoredChatMessage],
) -> list[list[StoredChatMessage]]:
    chunks: list[list[StoredChatMessage]] = []
    current_chunk: list[StoredChatMessage] = []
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


def _format_summary_messages(
    chat_session_id: int,
    messages: list[StoredChatMessage],
) -> str:
    lines = [
        f"요약 대상 대화 세션 ID: {chat_session_id}",
        "아래 대화 메시지를 시간 순서대로 읽고 보호자용 요약을 생성해줘.",
        "",
        "## 대화 메시지",
    ]
    lines.extend(_format_message_line(message) for message in messages)
    return "\n".join(lines)


def _format_chunk_summary_messages(
    chat_session_id: int,
    chunk_index: int,
    total_chunks: int,
    messages: list[StoredChatMessage],
) -> str:
    lines = [
        f"요약 대상 대화 세션 ID: {chat_session_id}",
        f"대화 구간: {chunk_index}/{total_chunks}",
        "아래는 긴 대화 중 일부 구간이야. 이 구간만 부분 요약해줘.",
        "",
        "## 대화 메시지",
    ]
    lines.extend(_format_message_line(message) for message in messages)
    return "\n".join(lines)


def _format_final_summary_messages(
    chat_session_id: int,
    chunk_summaries: list[str],
) -> str:
    lines = [
        f"요약 대상 대화 세션 ID: {chat_session_id}",
        "아래는 긴 대화를 구간별로 요약한 내용이야. 이를 종합해 최종 보호자용 요약을 작성해줘.",
        "",
        "## 구간별 부분 요약",
    ]

    for index, summary in enumerate(chunk_summaries, start=1):
        lines.append(f"{index}. {summary}")

    return "\n".join(lines)


def _format_message_line(message: StoredChatMessage) -> str:
    role = "아이" if message.sender_type == SenderType.USER else "캐릭터"
    interrupted_note = " (아이가 이전 응답 중 새로 이어서 말한 발화)" if message.is_interrupted else ""
    return f"- [{message.created_at.isoformat()}] {role}{interrupted_note}: {message.content}"


def _resolve_optional_text(value: str | None, default_value: str) -> str:
    if value is None or value.strip() == "":
        return default_value
    return value


def _parse_llm_json(content: str) -> dict[str, Any]:
    json_match = re.search(r"\{.*\}", content, re.DOTALL)
    try:
        if json_match:
            return json.loads(json_match.group())
        return json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("Chat summary JSON decode error: %s | Raw Content: %s", str(exc), content)
        raise ChatSummaryGenerationException(
            message="대화 요약 응답을 JSON으로 파싱할 수 없습니다.",
            data={"raw_content": content, "error": str(exc)},
        ) from exc
