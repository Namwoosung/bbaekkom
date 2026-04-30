import logging
import os
import tempfile
from pathlib import Path

from fastapi import UploadFile

from app.core.exceptions import STTValidationException

logger = logging.getLogger(__name__)

ALLOWED_WAV_CONTENT_TYPES = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/vnd.wave",
    "application/octet-stream",
}


def delete_temp_file(file_path: str) -> None:
    if os.path.exists(file_path):
        os.remove(file_path)
        logger.info("Deleted temporary audio file: %s", file_path)


async def save_upload_to_temp_wav(file: UploadFile) -> str:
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
