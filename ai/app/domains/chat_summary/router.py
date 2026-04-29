from fastapi import APIRouter

from app.domains.chat_summary.schemas import ChatSummaryRequest, ChatSummaryResponse
from app.domains.chat_summary.service import summarize_chat_session

router = APIRouter()


@router.post("/summary", response_model=ChatSummaryResponse)
async def summarize_chat(request: ChatSummaryRequest):
    """
    종료된 대화 세션의 메시지 목록을 받아 보호자용 대화 요약을 생성합니다.
    """
    return await summarize_chat_session(request)
