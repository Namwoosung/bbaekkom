import asyncio
import base64
import logging

import google.auth
from google.api_core.client_options import ClientOptions
from google.cloud import texttospeech

from app.core.config import settings
from app.core.exceptions import TTSProviderException, TTSValidationException
from app.domains.tts.schemas import (
    TtsAudioResponse,
    TtsSynthesizeData,
    TtsSynthesizeRequest,
    TtsSynthesizeResponse,
)
from app.domains.tts.voice_profiles import resolve_voice_profile

logger = logging.getLogger(__name__)

MAX_TTS_PROMPT_BYTES = 4000
MAX_TTS_TOTAL_BYTES = 8000


async def synthesize_speech(request: TtsSynthesizeRequest) -> TtsSynthesizeResponse:
    text = request.text.strip() if request.text else ""
    if not text:
        raise TTSValidationException(message="TTS 변환 대상 텍스트가 필요합니다.")

    profile = resolve_voice_profile(request.voice_type)
    voice_name = profile.voice_name
    style_prompt = profile.style_prompt
    _validate_input_size(text=text, prompt=style_prompt)

    try:
        audio_content = await asyncio.to_thread(
            _generate_tts_audio,
            text=text,
            voice_name=voice_name,
            style_prompt=style_prompt,
        )

        return TtsSynthesizeResponse(
            status=200,
            message="TTS 생성 성공",
            data=TtsSynthesizeData(
                model=settings.cloud_tts_model,
                voiceType=profile.voice_type,
                voiceName=voice_name,
                audio=TtsAudioResponse(
                    contentType=settings.cloud_tts_audio_content_type,
                    encoding=settings.cloud_tts_audio_encoding,
                    sampleRateHertz=settings.cloud_tts_sample_rate_hertz,
                    base64=audio_content,
                ),
            ),
        )
    except TTSProviderException:
        raise
    except Exception as exc:
        logger.exception("Gemini TTS synthesis failed: %s", str(exc))
        raise TTSProviderException(
            message="TTS 생성 중 오류가 발생했습니다.",
            data={"detail": str(exc)},
        ) from exc


def _generate_tts_audio(text: str, voice_name: str, style_prompt: str) -> str:
    client = _build_text_to_speech_client()
    synthesis_input = texttospeech.SynthesisInput(text=text, prompt=style_prompt)
    voice = texttospeech.VoiceSelectionParams(
        language_code=settings.cloud_tts_language_code,
        name=voice_name,
        model_name=settings.cloud_tts_model,
    )
    audio_config = texttospeech.AudioConfig(
        audio_encoding=_resolve_audio_encoding(),
        sample_rate_hertz=settings.cloud_tts_sample_rate_hertz,
    )

    response = client.synthesize_speech(
        input=synthesis_input,
        voice=voice,
        audio_config=audio_config,
    )

    if not response.audio_content:
        raise TTSProviderException(message="Cloud TTS 응답 음성 데이터가 비어 있습니다.")

    return base64.b64encode(response.audio_content).decode("utf-8")


def _build_text_to_speech_client() -> texttospeech.TextToSpeechClient:
    api_endpoint = (
        "texttospeech.googleapis.com"
        if settings.google_cloud_region == "global"
        else f"{settings.google_cloud_region}-texttospeech.googleapis.com"
    )
    credentials, detected_project_id = google.auth.default()
    quota_project_id = settings.google_cloud_project or detected_project_id
    if not quota_project_id:
        raise TTSProviderException(message="Google Cloud 프로젝트 ID를 확인할 수 없습니다.")

    if hasattr(credentials, "with_quota_project"):
        credentials = credentials.with_quota_project(quota_project_id)

    return texttospeech.TextToSpeechClient(
        credentials=credentials,
        client_options=ClientOptions(api_endpoint=api_endpoint)
    )


def _resolve_audio_encoding() -> texttospeech.AudioEncoding:
    try:
        return getattr(texttospeech.AudioEncoding, settings.cloud_tts_audio_encoding)
    except AttributeError as exc:
        raise TTSValidationException(
            message="지원하지 않는 TTS 오디오 인코딩입니다.",
            data={"audio_encoding": settings.cloud_tts_audio_encoding},
        ) from exc


def _validate_input_size(text: str, prompt: str) -> None:
    text_size = len(text.encode("utf-8"))
    prompt_size = len(prompt.encode("utf-8"))
    total_size = text_size + prompt_size

    if prompt_size > MAX_TTS_PROMPT_BYTES:
        raise TTSValidationException(
            message="TTS 스타일 프롬프트가 허용 길이를 초과했습니다.",
            data={"prompt_bytes": prompt_size, "max_bytes": MAX_TTS_PROMPT_BYTES},
        )

    if total_size > MAX_TTS_TOTAL_BYTES:
        raise TTSValidationException(
            message="TTS 입력 전체 길이가 허용 길이를 초과했습니다.",
            data={
                "text_bytes": text_size,
                "prompt_bytes": prompt_size,
                "total_bytes": total_size,
                "max_bytes": MAX_TTS_TOTAL_BYTES,
            },
        )
