import logging
from openai import AsyncOpenAI
from app.core.config import settings
from app.core.exceptions import LLMException

from app.domains.llm_chat.prompts import CHILD_FRIENDLY_CHAT_PROMPT

logger = logging.getLogger(__name__)

# GMS API 설정을 사용하여 클라이언트 초기화
client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url
)

async def generate_child_friendly_reply(message: str) -> str:
    """
    prompt : 아이들을 위한 친절한 답변을 생성합니다. (1-2줄, 표준어, 쉬운 단어 사용)
    """
    try:
        response = await client.chat.completions.create(
            model=settings.gms_model,
            messages=[
                {"role": "developer", "content": CHILD_FRIENDLY_CHAT_PROMPT},
                {"role": "user", "content": message}
            ],
            max_completion_tokens=1000
        )
        
        reply = response.choices[0].message.content.strip()
        return reply

    except Exception as e:
        logger.exception(f"LLM Chat Service Error: {str(e)}")
        raise LLMException(
            message="답변을 생성하는 도중 오류가 발생했습니다.",
            data={"detail": str(e)}
        )
