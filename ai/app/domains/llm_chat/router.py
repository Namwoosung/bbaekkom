from fastapi import APIRouter
from app.domains.llm_chat.schemas import ChatRequest, ChatResponse
from app.domains.llm_chat.service import generate_child_friendly_reply

router = APIRouter()

@router.post("/talk", response_model=ChatResponse)
async def talk_to_ai(request: ChatRequest):
    """
    사용자의 메시지를 받아 아이들을 위한 AI 답변을 생성합니다.
    프로필, 캐릭터 정보, 히든 프롬프트를 고려하여 구조화된 응답을 반환합니다.
    """
    return await generate_child_friendly_reply(request)