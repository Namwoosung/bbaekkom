import time
from dataclasses import dataclass

from fastapi import UploadFile

from app.core.config import settings
from app.domains.chat_message.schemas import (
    ChatMessageAiResponse,
    ChatMessagePipelineData,
    ChatMessagePipelineMetrics,
    ChatMessagePipelineResponse,
    ChatMessageTtsResponse,
    ChatMessageUserResponse,
)
from app.domains.llm_chat.schemas import Animation, Emotion, MemoryData
from app.domains.stt.file_utils import delete_temp_file, save_upload_to_temp_wav
from app.domains.stt.service import transcribe_audio
from app.domains.tts.schemas import TtsSynthesizeRequest
from app.domains.tts.service import synthesize_speech


@dataclass(frozen=True)
class TemporaryAiReply:
    text: str
    display_text: str
    tts_text: str
    emotion: Emotion
    animation: Animation


async def process_chat_message(
    chat_session_id: int,
    file: UploadFile,
    is_interrupted: bool,
) -> ChatMessagePipelineResponse:
    pipeline_start_time = time.perf_counter()
    temp_path = await save_upload_to_temp_wav(file)

    try:
        stt_start_time = time.perf_counter()
        user_text = await transcribe_audio(temp_path)
        stt_latency_ms = _elapsed_ms(stt_start_time)

        ai_response = _build_temporary_ai_response(user_text=user_text)

        tts_start_time = time.perf_counter()
        # TODO. AI session context is not wired yet; use the default voice until voice_type is available.
        tts_response = await synthesize_speech(
            TtsSynthesizeRequest(text=ai_response.tts_text)
        )
        tts_latency_ms = _elapsed_ms(tts_start_time)

        return ChatMessagePipelineResponse(
            status=200,
            message="대화 메시지 처리 성공",
            data=ChatMessagePipelineData(
                chat_session_id=chat_session_id,
                isInterrupted=is_interrupted,
                user=ChatMessageUserResponse(text=user_text),
                memory=MemoryData(),
                response=ChatMessageAiResponse(
                    text=ai_response.text,
                    display_text=ai_response.display_text,
                    tts_text=ai_response.tts_text,
                    emotion=ai_response.emotion,
                    animation=ai_response.animation,
                    tts=ChatMessageTtsResponse(
                        content_type=tts_response.data.audio.content_type,
                        encoding=tts_response.data.audio.encoding,
                        sample_rate_hertz=tts_response.data.audio.sample_rate_hertz,
                        base64=tts_response.data.audio.base64,
                    ),
                ),
                metrics=ChatMessagePipelineMetrics(
                    latency_ms=_elapsed_ms(pipeline_start_time),
                    stt_latency_ms=stt_latency_ms,
                    tts_latency_ms=tts_latency_ms,
                    tts_model=settings.cloud_tts_model,
                ),
            ),
        )
    finally:
        delete_temp_file(temp_path)


def _build_temporary_ai_response(user_text: str) -> TemporaryAiReply:
    if user_text.strip():
        response_text = "네 말을 잘 들었어. 조금 더 이야기해 줄래?"
        display_text = "네 말을 잘 들었어!"
        tts_text = "네 말을 잘 들었어. 조금 더 이야기해 줄래?"
    else:
        response_text = "잘 못 들었어. 다시 한 번 말해 줄래?"
        display_text = "다시 말해 줄래?"
        tts_text = "잘 못 들었어. 다시 한 번 말해 줄래?"

    return TemporaryAiReply(
        text=response_text,
        display_text=display_text,
        tts_text=tts_text,
        emotion=Emotion.HAPPY,
        animation=Animation.WAVE,
    )


def _elapsed_ms(start_time: float) -> int:
    return int((time.perf_counter() - start_time) * 1000)
