from fastapi import APIRouter, File, Form, Path, UploadFile

from app.domains.chat_message.schemas import ChatMessagePipelineResponse
from app.domains.chat_message.service import process_chat_message

router = APIRouter()


@router.post(
    "/{chat_session_id}/messages/process",
    response_model=ChatMessagePipelineResponse,
)
async def process_message(
    chat_session_id: int = Path(...),
    file: UploadFile = File(...),
    is_interrupted: bool = Form(..., alias="isInterrupted"),
) -> ChatMessagePipelineResponse:
    return await process_chat_message(
        chat_session_id=chat_session_id,
        file=file,
        is_interrupted=is_interrupted,
    )
