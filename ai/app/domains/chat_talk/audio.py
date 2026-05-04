import asyncio
import os
import subprocess
import tempfile
from pathlib import Path

from fastapi import UploadFile

from app.core.exceptions import BaseAppException


SUPPORTED_AUDIO_CONTENT_TYPES = {
    "application/octet-stream",
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/vnd.wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/aac",
    "audio/webm",
    "audio/ogg",
    "audio/x-m4a",
    "audio/3gpp",
    "audio/amr",
}


CONTENT_TYPE_SUFFIXES = {
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/wave": ".wav",
    "audio/vnd.wave": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/mp4": ".m4a",
    "audio/aac": ".aac",
    "audio/webm": ".webm",
    "audio/ogg": ".ogg",
    "audio/x-m4a": ".m4a",
    "audio/3gpp": ".3gp",
    "audio/amr": ".amr",
}


class AudioFileRequiredException(BaseAppException):
    def __init__(self) -> None:
        super().__init__(
            message="음성 파일은 필수입니다.",
            status_code=400,
            error_code="AUDIO_FILE_REQUIRED",
        )


class UnsupportedAudioTypeException(BaseAppException):
    def __init__(self, content_type: str | None) -> None:
        super().__init__(
            message="지원하지 않는 음성 형식입니다.",
            status_code=400,
            error_code="UNSUPPORTED_AUDIO_TYPE",
            data={"content_type": content_type},
        )


class EmptyAudioFileException(BaseAppException):
    def __init__(self) -> None:
        super().__init__(
            message="음성 파일이 비어 있습니다.",
            status_code=400,
            error_code="EMPTY_AUDIO_FILE",
        )


class AudioConversionException(BaseAppException):
    def __init__(self, detail: str) -> None:
        super().__init__(
            message="STT 처리 중 오류가 발생했습니다.",
            status_code=502,
            error_code="STT_SERVICE_ERROR",
            data={"detail": detail},
        )


async def save_upload_as_stt_wav(file: UploadFile | None) -> str:
    if file is None:
        raise AudioFileRequiredException()

    _validate_content_type(file.content_type)
    source_path = await _save_upload_to_temp_file(file)
    wav_path = _make_temp_file_path(".wav")

    try:
        await asyncio.to_thread(_convert_to_pcm_wav, source_path, wav_path)
        if os.path.getsize(wav_path) == 0:
            raise EmptyAudioFileException()
        return wav_path
    except Exception:
        delete_temp_file(wav_path)
        raise
    finally:
        delete_temp_file(source_path)


def delete_temp_file(file_path: str | None) -> None:
    if file_path and os.path.exists(file_path):
        os.remove(file_path)


def _validate_content_type(content_type: str | None) -> None:
    if content_type and content_type not in SUPPORTED_AUDIO_CONTENT_TYPES:
        raise UnsupportedAudioTypeException(content_type=content_type)


async def _save_upload_to_temp_file(file: UploadFile) -> str:
    suffix = _resolve_suffix(file)
    temp_path = _make_temp_file_path(suffix)

    try:
        with open(temp_path, "wb") as temp_file:
            while chunk := await file.read(1024 * 1024):
                temp_file.write(chunk)

        if os.path.getsize(temp_path) == 0:
            raise EmptyAudioFileException()

        return temp_path
    except Exception:
        delete_temp_file(temp_path)
        raise
    finally:
        await file.close()


def _resolve_suffix(file: UploadFile) -> str:
    if file.filename:
        suffix = Path(file.filename).suffix.lower()
        if suffix:
            return suffix
    return CONTENT_TYPE_SUFFIXES.get(file.content_type or "", ".audio")


def _make_temp_file_path(suffix: str) -> str:
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    temp_path = temp_file.name
    temp_file.close()
    return temp_path


def _convert_to_pcm_wav(source_path: str, wav_path: str) -> None:
    command = [
        "ffmpeg",
        "-y",
        "-i",
        source_path,
        "-ac",
        "1",
        "-ar",
        "16000",
        "-acodec",
        "pcm_s16le",
        wav_path,
    ]
    try:
        completed = subprocess.run(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=False,
            timeout=60,
        )
    except FileNotFoundError as exc:
        raise AudioConversionException(detail="ffmpeg executable was not found.") from exc
    except subprocess.TimeoutExpired as exc:
        raise AudioConversionException(detail="ffmpeg conversion timed out.") from exc

    if completed.returncode != 0:
        raise AudioConversionException(detail=completed.stderr[-500:])
