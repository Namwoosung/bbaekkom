import logging
import os
import tempfile
from pathlib import Path

from fastapi import APIRouter, File, UploadFile

from app.core.exceptions import STTValidationException
from app.domains.stt.schemas import ConversationResponse, SttData, SttResponse, TtsData
from app.domains.stt.service import transcribe_audio

router = APIRouter()
logger = logging.getLogger(__name__)

# 클라이언트와 Spring 백엔드가 보내는 WAV MIME 타입이 환경마다 조금씩 다를 수 있어
# WAV 계열 content-type과 일부 업로더가 사용하는 application/octet-stream을 허용합니다.
ALLOWED_WAV_CONTENT_TYPES = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/vnd.wave",
    "application/octet-stream",
}


def _delete_temp_file(file_path: str) -> None:
    if os.path.exists(file_path):
        os.remove(file_path)
        logger.info("임시 WAV 파일 삭제: %s", file_path)


async def _save_upload_to_temp_wav(file: UploadFile) -> str:
    """
    multipart/form-data로 받은 업로드 파일을 임시 WAV 파일로 저장합니다.

    FastAPI UploadFile은 스트림 형태라 Qwen3-ASR 추론 함수에 바로 넘기기보다
    OS 임시 파일에 저장한 뒤 경로를 넘기는 방식이 단순합니다.
    이 함수에서는 파일명, 확장자, content-type, 빈 파일 여부까지만 검증합니다.
    """
    if not file.filename:
        raise STTValidationException(message="오디오 파일이 필요합니다.")

    if Path(file.filename).suffix.lower() != ".wav":
        raise STTValidationException(
            message="WAV 오디오 파일만 지원합니다.",
            data={"file_name": file.filename},
        )

    if file.content_type and file.content_type not in ALLOWED_WAV_CONTENT_TYPES:
        raise STTValidationException(
            message="지원하지 않는 오디오 Content-Type입니다.",
            data={"content_type": file.content_type},
        )

    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
    temp_path = temp_file.name

    try:
        with temp_file:
            while chunk := await file.read(1024 * 1024):
                temp_file.write(chunk)

        if os.path.getsize(temp_path) == 0:
            raise STTValidationException(message="업로드된 오디오 파일이 비어 있습니다.")

        return temp_path
    except Exception:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise
    finally:
        await file.close()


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
    """
    STT 변환 API입니다.

    요청 경로:
    POST /api/v1/stt/transcribe

    요청 형식:
    - Content-Type: multipart/form-data
    - field name: file
    - file: WAV 오디오 파일

    처리 흐름:
    1. 업로드 파일을 임시 WAV 파일로 저장합니다.
    2. STT 전처리 파이프라인으로 mono/16kHz 변환, VAD trim, 볼륨 정규화를 수행합니다.
    3. Qwen3-ASR 모델로 텍스트를 추출합니다.
    4. Spring 백엔드 응답 규격에 맞춰 status/message/data 형태로 반환합니다.
    """
    temp_path = await _save_upload_to_temp_wav(file)
    logger.info("업로드 WAV 임시 저장: %s", temp_path)

    try:
        text = await transcribe_audio(temp_path)
        return _build_response(text=text, message="STT 변환 성공")
    finally:
        _delete_temp_file(temp_path)
