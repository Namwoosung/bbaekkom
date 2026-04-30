from fastapi import APIRouter, File, UploadFile

from app.domains.stt.file_utils import delete_temp_file, save_upload_to_temp_wav
from app.domains.stt.schemas import ConversationResponse, SttData, SttResponse, TtsData
from app.domains.stt.service import transcribe_audio

router = APIRouter()


def _build_response(text: str, message: str) -> SttResponse:
    return SttResponse(
        status=200,
        message=message,
        data=ConversationResponse(
            user=SttData(text=text),
            ai=TtsData(text=""),
        ),
    )


@router.post("/transcribe", response_model=SttResponse)
async def transcribe(file: UploadFile = File(...)) -> SttResponse:
    temp_path = await save_upload_to_temp_wav(file)

    try:
        text = await transcribe_audio(temp_path)
        return _build_response(text=text, message="STT 변환 성공")
    finally:
        delete_temp_file(temp_path)
