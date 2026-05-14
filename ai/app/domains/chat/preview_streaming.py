import asyncio
import base64
import json
import logging
import queue
import threading
from dataclasses import dataclass
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect
from google.api_core.client_options import ClientOptions
from google.cloud import speech
from google.oauth2 import service_account

from app.core.config import settings

logger = logging.getLogger(__name__)

AUDIO_QUEUE_TIMEOUT_SECONDS = 0.5
GOOGLE_PROVIDER = "google-cloud-speech"


@dataclass
class PreviewControlState:
    speech_started: bool = False
    sample_rate: int = 16000
    sequence: int = 0


async def handle_chat_preview_stream(websocket: WebSocket, chat_session_id: int) -> None:
    await websocket.accept()

    audio_queue: queue.Queue[bytes | None] = queue.Queue()
    event_queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()
    stop_event = threading.Event()
    loop = asyncio.get_running_loop()
    state = PreviewControlState()
    worker_thread: threading.Thread | None = None
    sender_task = asyncio.create_task(_send_preview_events(websocket, event_queue))

    try:
        while True:
            message = await websocket.receive()

            if "text" in message and message["text"] is not None:
                payload = json.loads(message["text"])
                message_type = payload.get("type")

                if message_type == "speech_start":
                    data = payload.get("data") or {}
                    state.sample_rate = int(data.get("sampleRate") or 16000)
                    if state.sample_rate != 16000:
                        await websocket.send_json(
                            _error_event(
                                "UNSUPPORTED_PREVIEW_AUDIO_FORMAT",
                                "Preview audio must be 16kHz PCM16LE mono.",
                            )
                        )
                        continue

                    state.speech_started = True
                    state.sequence = 0
                    _drain_audio_queue(audio_queue)
                    stop_event.clear()
                    worker_thread = threading.Thread(
                        target=_run_google_streaming_worker,
                        kwargs={
                            "audio_queue": audio_queue,
                            "event_queue": event_queue,
                            "loop": loop,
                            "stop_event": stop_event,
                            "chat_session_id": chat_session_id,
                            "state": state,
                        },
                        name=f"google-stt-preview-{chat_session_id}",
                        daemon=True,
                    )
                    worker_thread.start()
                    await websocket.send_json(
                        {
                            "type": "listening",
                            "data": {"chatSessionId": chat_session_id},
                        }
                    )
                    continue

                if message_type == "speech_end":
                    state.speech_started = False
                    audio_queue.put(None)
                    continue

                if message_type == "ping":
                    await websocket.send_json({"type": "pong"})
                    continue

            if "bytes" in message and message["bytes"] is not None:
                if state.speech_started:
                    audio_queue.put(message["bytes"])
                continue

            if message.get("type") == "websocket.disconnect":
                break
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        logger.exception("Chat preview websocket failed - chatSessionId=%s", chat_session_id)
        try:
            await websocket.send_json(
                _error_event(
                    "STREAMING_STT_PROVIDER_ERROR",
                    "Real-time speech preview failed.",
                    {"detail": str(exc)},
                )
            )
        except Exception:
            pass
    finally:
        stop_event.set()
        audio_queue.put(None)
        sender_task.cancel()
        if worker_thread and worker_thread.is_alive():
            worker_thread.join(timeout=1.0)


async def _send_preview_events(
    websocket: WebSocket,
    event_queue: asyncio.Queue[dict[str, Any]],
) -> None:
    while True:
        event = await event_queue.get()
        await websocket.send_json(event)


def _run_google_streaming_worker(
    audio_queue: queue.Queue[bytes | None],
    event_queue: asyncio.Queue[dict[str, Any]],
    loop: asyncio.AbstractEventLoop,
    stop_event: threading.Event,
    chat_session_id: int,
    state: PreviewControlState,
) -> None:
    try:
        client = _build_speech_client()
        streaming_config = speech.StreamingRecognitionConfig(
            config=speech.RecognitionConfig(
                encoding=speech.RecognitionConfig.AudioEncoding.LINEAR16,
                sample_rate_hertz=16000,
                language_code="ko-KR",
                enable_automatic_punctuation=True,
                model="latest_short",
            ),
            interim_results=True,
            single_utterance=False,
        )
        responses = client.streaming_recognize(
            config=streaming_config,
            requests=_audio_request_iterator(audio_queue, stop_event),
        )

        for response in responses:
            if stop_event.is_set():
                break
            for result in response.results:
                if not result.alternatives:
                    continue
                transcript = result.alternatives[0].transcript.strip()
                if not transcript:
                    continue
                state.sequence += 1
                asyncio.run_coroutine_threadsafe(
                    event_queue.put(
                        {
                            "type": "stt_preview",
                            "data": {
                                "chatSessionId": chat_session_id,
                                "transcript": transcript,
                                "isFinal": bool(result.is_final),
                                "sequence": state.sequence,
                                "stability": float(result.stability or 0.0),
                                "provider": GOOGLE_PROVIDER,
                            },
                        }
                    ),
                    loop,
                )
    except Exception as exc:
        logger.warning("Google STT preview failed - chatSessionId=%s detail=%s", chat_session_id, exc)
        asyncio.run_coroutine_threadsafe(
            event_queue.put(
                _error_event(
                    "STREAMING_STT_PROVIDER_ERROR",
                    "Real-time speech preview failed.",
                    {"detail": str(exc)},
                )
            ),
            loop,
        )


def _audio_request_iterator(
    audio_queue: queue.Queue[bytes | None],
    stop_event: threading.Event,
):
    while not stop_event.is_set():
        try:
            chunk = audio_queue.get(timeout=AUDIO_QUEUE_TIMEOUT_SECONDS)
        except queue.Empty:
            continue
        if chunk is None:
            break
        if chunk:
            yield speech.StreamingRecognizeRequest(audio_content=chunk)


def _build_speech_client() -> speech.SpeechClient:
    credentials, _ = _load_google_credentials()
    api_endpoint = (
        "speech.googleapis.com"
        if settings.google_cloud_region == "global"
        else f"{settings.google_cloud_region}-speech.googleapis.com"
    )
    return speech.SpeechClient(
        credentials=credentials,
        client_options=ClientOptions(api_endpoint=api_endpoint),
    )


def _load_google_credentials():
    if not settings.google_service_account_base64:
        raise RuntimeError("GOOGLE_SERVICE_ACCOUNT_BASE64 is required for Google STT preview.")

    decoded_json = base64.b64decode(
        settings.google_service_account_base64.strip(),
        validate=True,
    ).decode("utf-8")
    service_account_info = json.loads(decoded_json)
    credentials = service_account.Credentials.from_service_account_info(service_account_info)
    quota_project_id = settings.google_cloud_project or service_account_info.get("project_id")
    if quota_project_id and hasattr(credentials, "with_quota_project"):
        credentials = credentials.with_quota_project(quota_project_id)
    return credentials, service_account_info.get("project_id")


def _drain_audio_queue(audio_queue: queue.Queue[bytes | None]) -> None:
    while True:
        try:
            audio_queue.get_nowait()
        except queue.Empty:
            return


def _error_event(code: str, message: str, data: dict[str, Any] | None = None) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "code": code,
        "message": message,
    }
    if data:
        payload.update(data)
    return {
        "type": "error",
        "data": payload,
    }
