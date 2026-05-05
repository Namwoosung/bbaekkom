import logging
import re
from datetime import datetime

from sqlalchemy import text
from sqlalchemy.engine import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import BaseAppException
from app.domains.chat_message.schemas import (
    ChatSessionPayload,
    StoredChatMessage,
    StoredChatSession,
)
from app.domains.llm_chat.schemas import SenderType

logger = logging.getLogger(__name__)


class ChatDatabaseException(BaseAppException):
    def __init__(self, message: str = "대화 데이터 처리 중 오류가 발생했습니다.", data: dict | None = None) -> None:
        super().__init__(
            message=message,
            status_code=502,
            error_code="CHAT_DATABASE_ERROR",
            data=data,
        )


async def upsert_chat_session(
    db: AsyncSession,
    session: ChatSessionPayload,
    character_id: int,
) -> None:
    try:
        await db.execute(
            text(
                """
                INSERT INTO chat_sessions (
                    chat_session_id,
                    character_id,
                    is_active,
                    requested_timer_minutes,
                    actual_duration_seconds,
                    started_at,
                    ended_at,
                    conversation_summary
                )
                VALUES (
                    :chat_session_id,
                    :character_id,
                    :is_active,
                    :requested_timer_minutes,
                    :actual_duration_seconds,
                    :started_at,
                    :ended_at,
                    NULL
                )
                ON CONFLICT (chat_session_id)
                DO UPDATE SET
                    character_id = EXCLUDED.character_id,
                    is_active = EXCLUDED.is_active,
                    requested_timer_minutes = EXCLUDED.requested_timer_minutes,
                    actual_duration_seconds = EXCLUDED.actual_duration_seconds,
                    started_at = EXCLUDED.started_at,
                    ended_at = EXCLUDED.ended_at
                """
            ),
            {
                "chat_session_id": session.chat_session_id,
                "character_id": character_id,
                "is_active": session.is_active,
                "requested_timer_minutes": session.requested_timer_minutes,
                "actual_duration_seconds": session.actual_duration_seconds,
                "started_at": session.started_at,
                "ended_at": session.ended_at,
            },
        )
    except Exception as exc:
        logger.exception("Failed to upsert chat session: %s", session.chat_session_id)
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


async def update_finalized_chat_session(
    db: AsyncSession,
    session: ChatSessionPayload,
    conversation_summary: str,
) -> None:
    try:
        await db.execute(
            text(
                """
                UPDATE chat_sessions
                SET
                    is_active = :is_active,
                    requested_timer_minutes = :requested_timer_minutes,
                    actual_duration_seconds = :actual_duration_seconds,
                    started_at = :started_at,
                    ended_at = :ended_at,
                    conversation_summary = :conversation_summary
                WHERE chat_session_id = :chat_session_id
                """
            ),
            {
                "chat_session_id": session.chat_session_id,
                "is_active": session.is_active,
                "requested_timer_minutes": session.requested_timer_minutes,
                "actual_duration_seconds": session.actual_duration_seconds,
                "started_at": session.started_at,
                "ended_at": session.ended_at,
                "conversation_summary": conversation_summary,
            },
        )
    except Exception as exc:
        logger.exception("Failed to finalize chat session: %s", session.chat_session_id)
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


async def find_chat_session(
    db: AsyncSession,
    chat_session_id: int,
) -> StoredChatSession | None:
    try:
        result = await db.execute(
            text(
                """
                SELECT
                    chat_session_id,
                    character_id,
                    is_active,
                    requested_timer_minutes,
                    actual_duration_seconds,
                    started_at,
                    ended_at,
                    conversation_summary
                FROM chat_sessions
                WHERE chat_session_id = :chat_session_id
                """
            ),
            {"chat_session_id": chat_session_id},
        )
        row = result.mappings().first()
        return _to_stored_chat_session(row) if row else None
    except Exception as exc:
        logger.exception("Failed to find chat session: %s", chat_session_id)
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


async def insert_chat_message(
    db: AsyncSession,
    chat_session_id: int,
    sender_type: SenderType,
    content: str,
    response_latency_ms: int | None = None,
    is_interrupted: bool = False,
    created_at: datetime | None = None,
) -> int:
    try:
        result = await db.execute(
            text(
                """
                INSERT INTO chat_messages (
                    chat_session_id,
                    sender_type,
                    content,
                    response_latency_ms,
                    created_at,
                    is_interrupted
                )
                VALUES (
                    :chat_session_id,
                    :sender_type,
                    :content,
                    :response_latency_ms,
                    :created_at,
                    :is_interrupted
                )
                RETURNING chat_message_id
                """
            ),
            {
                "chat_session_id": chat_session_id,
                "sender_type": sender_type.value,
                "content": content,
                "response_latency_ms": response_latency_ms,
                "created_at": created_at or datetime.now(),
                "is_interrupted": is_interrupted,
            },
        )
        return int(result.scalar_one())
    except Exception as exc:
        logger.exception("Failed to insert chat message: %s", chat_session_id)
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


async def insert_processed_chat_messages(
    db: AsyncSession,
    chat_session_id: int,
    user_text: str,
    system_text: str,
    response_latency_ms: int,
    is_interrupted: bool,
) -> None:
    await insert_chat_message(
        db=db,
        chat_session_id=chat_session_id,
        sender_type=SenderType.USER,
        content=user_text,
        is_interrupted=is_interrupted,
    )
    await insert_chat_message(
        db=db,
        chat_session_id=chat_session_id,
        sender_type=SenderType.SYSTEM,
        content=system_text,
        response_latency_ms=response_latency_ms,
        is_interrupted=False,
    )


async def find_recent_current_messages(
    db: AsyncSession,
    chat_session_id: int,
    limit: int = 10,
) -> list[StoredChatMessage]:
    try:
        result = await db.execute(
            text(
                """
                SELECT *
                FROM (
                    SELECT
                        chat_message_id,
                        chat_session_id,
                        sender_type,
                        content,
                        response_latency_ms,
                        created_at,
                        is_interrupted
                    FROM chat_messages
                    WHERE chat_session_id = :chat_session_id
                    ORDER BY created_at DESC, chat_message_id DESC
                    LIMIT :limit
                ) recent_messages
                ORDER BY created_at ASC, chat_message_id ASC
                """
            ),
            {"chat_session_id": chat_session_id, "limit": limit},
        )
        return [_to_stored_chat_message(row) for row in result.mappings().all()]
    except Exception as exc:
        logger.exception("Failed to find recent chat messages: %s", chat_session_id)
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


async def find_relevant_messages(
    db: AsyncSession,
    user_text: str,
    limit: int = 10,
) -> list[StoredChatMessage]:
    keywords = _extract_search_keywords(user_text)
    if not keywords:
        return []

    conditions = []
    params: dict[str, str | int] = {"limit": limit}
    for index, keyword in enumerate(keywords):
        param_name = f"keyword_{index}"
        conditions.append(f"content ILIKE :{param_name}")
        params[param_name] = f"%{keyword}%"

    try:
        result = await db.execute(
            text(
                f"""
                SELECT
                    chat_message_id,
                    chat_session_id,
                    sender_type,
                    content,
                    response_latency_ms,
                    created_at,
                    is_interrupted
                FROM chat_messages
                WHERE {" OR ".join(conditions)}
                ORDER BY created_at DESC, chat_message_id DESC
                LIMIT :limit
                """
            ),
            params,
        )
        messages = [_to_stored_chat_message(row) for row in result.mappings().all()]
        for message in messages:
            message.similarity_score = 0.0
        return messages
    except Exception as exc:
        logger.exception("Failed to find relevant chat messages.")
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


async def find_recent_chat_sessions(
    db: AsyncSession,
    chat_session_id: int,
    character_id: int,
    limit: int = 3,
) -> list[StoredChatSession]:
    try:
        result = await db.execute(
            text(
                """
                SELECT
                    chat_session_id,
                    character_id,
                    is_active,
                    requested_timer_minutes,
                    actual_duration_seconds,
                    started_at,
                    ended_at,
                    conversation_summary
                FROM chat_sessions
                WHERE character_id = :character_id
                   OR chat_session_id = :chat_session_id
                ORDER BY started_at DESC, chat_session_id DESC
                LIMIT :limit
                """
            ),
            {
                "chat_session_id": chat_session_id,
                "character_id": character_id,
                "limit": limit,
            },
        )
        return [_to_stored_chat_session(row) for row in result.mappings().all()]
    except Exception as exc:
        logger.exception("Failed to find recent chat sessions: %s", chat_session_id)
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


async def find_all_session_messages(
    db: AsyncSession,
    chat_session_id: int,
) -> list[StoredChatMessage]:
    try:
        result = await db.execute(
            text(
                """
                SELECT
                    chat_message_id,
                    chat_session_id,
                    sender_type,
                    content,
                    response_latency_ms,
                    created_at,
                    is_interrupted
                FROM chat_messages
                WHERE chat_session_id = :chat_session_id
                ORDER BY created_at ASC, chat_message_id ASC
                """
            ),
            {"chat_session_id": chat_session_id},
        )
        return [_to_stored_chat_message(row) for row in result.mappings().all()]
    except Exception as exc:
        logger.exception("Failed to find all session messages: %s", chat_session_id)
        raise ChatDatabaseException(data={"detail": str(exc)}) from exc


def _to_stored_chat_session(row: RowMapping) -> StoredChatSession:
    return StoredChatSession(
        chat_session_id=row["chat_session_id"],
        character_id=row["character_id"],
        is_active=row["is_active"],
        requested_timer_minutes=row["requested_timer_minutes"],
        actual_duration_seconds=row["actual_duration_seconds"],
        started_at=row["started_at"],
        ended_at=row["ended_at"],
        conversation_summary=row["conversation_summary"],
    )


def _to_stored_chat_message(row: RowMapping) -> StoredChatMessage:
    return StoredChatMessage(
        chat_message_id=row["chat_message_id"],
        chat_session_id=row["chat_session_id"],
        sender_type=row["sender_type"],
        content=row["content"],
        response_latency_ms=row["response_latency_ms"],
        created_at=row["created_at"],
        is_interrupted=row["is_interrupted"],
    )


def _extract_search_keywords(user_text: str) -> list[str]:
    words = re.findall(r"[0-9A-Za-z가-힣]{2,}", user_text)
    deduped_words = list(dict.fromkeys(words))
    return deduped_words[:5]
