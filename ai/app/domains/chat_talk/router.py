from fastapi import APIRouter, File, Form, Path, UploadFile

from app.domains.chat_talk.schemas import ChatTalkResponse
from app.domains.chat_talk.service import process_chat_talk

router = APIRouter()


@router.post(
    "/{chat_session_id}/talk",
    response_model=ChatTalkResponse,
)
async def talk(
    chat_session_id: int = Path(...),
    file: UploadFile | None = File(None),
    is_interrupted: bool = Form(...),
    request: str | None = Form(None),
) -> ChatTalkResponse:
    return await process_chat_talk(
        chat_session_id=chat_session_id,
        file=file,
        is_interrupted=is_interrupted,
        request=request,
    )
