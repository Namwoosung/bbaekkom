import json
import time
from datetime import datetime

from fastapi import UploadFile
from pydantic import ValidationError

from app.core.config import settings
from app.core.exceptions import BaseAppException, STTModelException, STTValidationException
from app.domains.chat_talk.audio import delete_temp_file, save_upload_as_stt_wav
from app.domains.chat_talk.schemas import (
    ChatTalkAiResponse,
    ChatTalkContextRequest,
    ChatTalkData,
    ChatTalkMetrics,
    ChatTalkResponse,
    ChatTalkTtsResponse,
    ChatTalkUserResponse,
)
from app.domains.llm_chat.schemas import ChatRequest, UserInput
from app.domains.llm_chat.service import generate_child_friendly_reply
from app.domains.stt.service import transcribe_audio
from app.domains.tts.schemas import TtsSynthesizeRequest
from app.domains.tts.service import synthesize_speech


class ChatTalkRequestValidationException(BaseAppException):
    def __init__(self, details: dict | None = None) -> None:
        super().__init__(
            message="요청 데이터 검증에 실패했습니다.",
            status_code=400,
            error_code="REQUEST_VALIDATION_ERROR",
            data=details,
        )


class ChatSessionIdMismatchException(BaseAppException):
    def __init__(self, path_chat_session_id: int, request_chat_session_id: int) -> None:
        super().__init__(
            message="대화 세션 ID가 일치하지 않습니다.",
            status_code=400,
            error_code="CHAT_SESSION_ID_MISMATCH",
            data={
                "path_chat_session_id": path_chat_session_id,
                "request_chat_session_id": request_chat_session_id,
            },
        )


async def process_chat_talk(
    chat_session_id: int,
    file: UploadFile | None,
    is_interrupted: bool,
    request: str | None,
) -> ChatTalkResponse:
    del is_interrupted

    pipeline_start_time = time.perf_counter()
    context = _parse_context_request(request)
    _validate_chat_session_id(chat_session_id, context.session.chat_session_id)

    wav_path = await save_upload_as_stt_wav(file)

    try:
        try:
            user_text = await transcribe_audio(wav_path)
        except (STTModelException, STTValidationException) as exc:
            raise BaseAppException(
                message="STT 처리 중 오류가 발생했습니다.",
                status_code=502,
                error_code="STT_SERVICE_ERROR",
                data=getattr(exc, "data", None),
            ) from exc
        llm_request = _build_llm_request(context=context, user_text=user_text)
        llm_response = await generate_child_friendly_reply(llm_request)

        tts_start_time = time.perf_counter()
        tts_response = await synthesize_speech(
            TtsSynthesizeRequest(
                text=llm_response.data.response.tts_text,
                voiceType=context.character.voice_type,
            )
        )
        tts_latency_ms = _elapsed_ms(tts_start_time)

        return ChatTalkResponse(
            status=200,
            message="대화 메시지 처리 성공",
            data=ChatTalkData(
                user=ChatTalkUserResponse(text=user_text),
                memory=llm_response.data.memory,
                response=ChatTalkAiResponse(
                    text=llm_response.data.response.text,
                    display_text=llm_response.data.response.display_text,
                    tts_text=llm_response.data.response.tts_text,
                    emotion=llm_response.data.response.emotion,
                    animation=llm_response.data.response.animation,
                    tts=ChatTalkTtsResponse(
                        content_type=tts_response.data.audio.content_type,
                        encoding=tts_response.data.audio.encoding,
                        sample_rate_hertz=tts_response.data.audio.sample_rate_hertz,
                        base64=tts_response.data.audio.base64,
                    ),
                ),
                metrics=ChatTalkMetrics(
                    latency_ms=_elapsed_ms(pipeline_start_time),
                    prompt_tokens=llm_response.data.metrics.prompt_tokens,
                    completion_tokens=llm_response.data.metrics.completion_tokens,
                    tts_latency_ms=tts_latency_ms,
                    model=llm_response.data.metrics.model,
                    tts_model=settings.cloud_tts_model,
                ),
            ),
        )
    finally:
        delete_temp_file(wav_path)


def _parse_context_request(request: str | None) -> ChatTalkContextRequest:
    if request is None or not request.strip():
        raise ChatTalkRequestValidationException(
            details={"detail": "request form field is required."}
        )

    try:
        return ChatTalkContextRequest.model_validate_json(request)
    except json.JSONDecodeError as exc:
        raise ChatTalkRequestValidationException(
            details={"detail": "request must be a valid JSON string.", "error": str(exc)}
        ) from exc
    except ValidationError as exc:
        raise ChatTalkRequestValidationException(details={"errors": exc.errors()}) from exc


def _validate_chat_session_id(path_chat_session_id: int, request_chat_session_id: int) -> None:
    if path_chat_session_id != request_chat_session_id:
        raise ChatSessionIdMismatchException(
            path_chat_session_id=path_chat_session_id,
            request_chat_session_id=request_chat_session_id,
        )


def _build_llm_request(context: ChatTalkContextRequest, user_text: str) -> ChatRequest:
    return ChatRequest(
        session=context.session,
        profile=context.profile,
        character=context.character,
        hidden_prompts=context.hidden_prompts,
        current_session_messages=context.current_session_messages,
        past_sessions=context.past_sessions,
        past_messages=context.past_messages,
        parent_reports=context.parent_reports,
        user_input=UserInput(text=user_text, created_at=datetime.now()),
    )


def _elapsed_ms(start_time: float) -> int:
    return int((time.perf_counter() - start_time) * 1000)
