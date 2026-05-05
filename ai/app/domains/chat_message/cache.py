import logging

from redis.asyncio import Redis

from app.core.exceptions import BaseAppException
from app.domains.chat_message.schemas import ChatSessionContext, ChatSessionInitRequest

logger = logging.getLogger(__name__)

CHAT_SESSION_CONTEXT_KEY_FORMAT = "chat:session:{chat_session_id}:context"


class ChatRedisException(BaseAppException):
    def __init__(self, message: str = "세션 컨텍스트 처리 중 Redis 오류가 발생했습니다.", data: dict | None = None) -> None:
        super().__init__(
            message=message,
            status_code=502,
            error_code="CHAT_REDIS_ERROR",
            data=data,
        )


def build_chat_session_context_key(chat_session_id: int) -> str:
    return CHAT_SESSION_CONTEXT_KEY_FORMAT.format(chat_session_id=chat_session_id)


async def save_chat_session_context(
    redis_client: Redis,
    request: ChatSessionInitRequest,
) -> None:
    context = ChatSessionContext(
        profile=request.profile,
        character=request.character,
        hidden_prompts=request.hidden_prompts,
    )
    key = build_chat_session_context_key(request.session.chat_session_id)

    try:
        await redis_client.set(key, context.model_dump_json())
    except Exception as exc:
        logger.exception("Failed to save chat session context: %s", request.session.chat_session_id)
        raise ChatRedisException(data={"detail": str(exc)}) from exc


async def find_chat_session_context(
    redis_client: Redis,
    chat_session_id: int,
) -> ChatSessionContext | None:
    key = build_chat_session_context_key(chat_session_id)

    try:
        raw_context = await redis_client.get(key)
        if raw_context is None:
            return None
        return ChatSessionContext.model_validate_json(raw_context)
    except ChatRedisException:
        raise
    except Exception as exc:
        logger.exception("Failed to find chat session context: %s", chat_session_id)
        raise ChatRedisException(data={"detail": str(exc)}) from exc


async def delete_chat_session_context(
    redis_client: Redis,
    chat_session_id: int,
) -> None:
    key = build_chat_session_context_key(chat_session_id)

    try:
        await redis_client.delete(key)
    except Exception as exc:
        logger.exception("Failed to delete chat session context: %s", chat_session_id)
        raise ChatRedisException(data={"detail": str(exc)}) from exc
