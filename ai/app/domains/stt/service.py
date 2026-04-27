import audioop
import asyncio
import logging
import math
import os
import re
import tempfile
import wave
from dataclasses import asdict, dataclass
from typing import Any

from app.core.config import settings
from app.core.exceptions import STTModelException, STTValidationException

logger = logging.getLogger(__name__)

_model: Any | None = None
_model_lock = asyncio.Lock()
_silero_vad_model: Any | None = None

HANGUL_PATTERN = re.compile(r"[가-힣]")

TARGET_SAMPLE_RATE = 16_000
TARGET_SAMPLE_WIDTH = 2
VAD_PADDING_MS = 200
SILERO_VAD_THRESHOLD = 0.35
SILERO_MIN_SPEECH_DURATION_MS = 150
SILERO_MIN_SILENCE_DURATION_MS = 100
MIN_AUDIO_SECONDS = 0.25
MIN_RMS = 80.0
TARGET_RMS = 3_000.0
MAX_PEAK = 32_000


@dataclass(frozen=True)
class AudioMetrics:
    duration_seconds: float
    rms: float
    peak: int
    silence_ratio: float


@dataclass(frozen=True)
class PreprocessResult:
    file_path: str
    input_metrics: AudioMetrics
    output_metrics: AudioMetrics
    speech_detected: bool

    def to_log_dict(self) -> dict:
        return asdict(self)


def preprocess_for_stt(file_path: str) -> PreprocessResult:
    """
    Qwen3-ASR 입력을 위한 초기 오디오 전처리 파이프라인입니다.

    처리 순서:
    1. WAV PCM을 mono/16kHz/16-bit로 통일
    2. duration, RMS, peak, silence ratio 측정
    3. Silero VAD로 앞뒤 무음 제거
    4. RMS/peak 기준 볼륨 정규화
    5. 전처리된 임시 WAV 파일 생성
    """
    pcm, sample_rate = _load_wav_as_mono_16k_pcm(file_path)
    input_speech_timestamps = _get_silero_speech_timestamps(pcm, sample_rate)
    input_metrics = _measure_metrics(pcm, sample_rate, input_speech_timestamps)
    _validate_audio(input_metrics)

    trimmed_pcm, speech_detected = _trim_silence_with_vad(
        pcm,
        sample_rate,
        input_speech_timestamps,
    )
    normalized_pcm = _normalize_pcm(trimmed_pcm)
    output_speech_timestamps = _get_silero_speech_timestamps(normalized_pcm, sample_rate)
    output_metrics = _measure_metrics(normalized_pcm, sample_rate, output_speech_timestamps)
    _validate_audio(output_metrics)

    output_path = _write_temp_wav(normalized_pcm, sample_rate)
    result = PreprocessResult(
        file_path=output_path,
        input_metrics=input_metrics,
        output_metrics=output_metrics,
        speech_detected=speech_detected,
    )
    logger.info("STT 오디오 전처리 완료: %s", result.to_log_dict())
    return result


def _load_wav_as_mono_16k_pcm(file_path: str) -> tuple[bytes, int]:
    try:
        with wave.open(file_path, "rb") as wav_file:
            channels = wav_file.getnchannels()
            sample_width = wav_file.getsampwidth()
            sample_rate = wav_file.getframerate()
            compression = wav_file.getcomptype()
            raw_pcm = wav_file.readframes(wav_file.getnframes())
    except wave.Error as exc:
        raise STTValidationException(
            message="올바른 WAV 오디오 파일이 아닙니다.",
            data={"detail": str(exc)},
        ) from exc

    if compression != "NONE":
        raise STTValidationException(
            message="압축되지 않은 PCM WAV 파일만 지원합니다.",
            data={"compression": compression},
        )

    if channels < 1:
        raise STTValidationException(message="WAV 채널 정보가 올바르지 않습니다.")

    if sample_width not in {1, 2, 3, 4}:
        raise STTValidationException(
            message="지원하지 않는 WAV sample width입니다.",
            data={"sample_width": sample_width},
        )

    pcm = raw_pcm
    width = sample_width

    if width == 1:
        pcm = audioop.bias(pcm, width, -128)

    if channels == 2:
        pcm = audioop.tomono(pcm, width, 0.5, 0.5)
    elif channels > 2:
        raise STTValidationException(
            message="mono 또는 stereo WAV 파일만 지원합니다.",
            data={"channels": channels},
        )

    if width != TARGET_SAMPLE_WIDTH:
        pcm = audioop.lin2lin(pcm, width, TARGET_SAMPLE_WIDTH)

    if sample_rate != TARGET_SAMPLE_RATE:
        pcm, _ = audioop.ratecv(
            pcm,
            TARGET_SAMPLE_WIDTH,
            1,
            sample_rate,
            TARGET_SAMPLE_RATE,
            None,
        )

    return pcm, TARGET_SAMPLE_RATE


def _measure_metrics(
    pcm: bytes,
    sample_rate: int,
    speech_timestamps: list[dict[str, int]] | None = None,
) -> AudioMetrics:
    frame_count = len(pcm) // TARGET_SAMPLE_WIDTH
    duration_seconds = frame_count / sample_rate if sample_rate else 0.0

    if not pcm:
        return AudioMetrics(duration_seconds=0.0, rms=0.0, peak=0, silence_ratio=1.0)

    rms = float(audioop.rms(pcm, TARGET_SAMPLE_WIDTH))
    peak = int(audioop.max(pcm, TARGET_SAMPLE_WIDTH))
    silence_ratio = _calculate_silero_silence_ratio(
        speech_timestamps or [],
        frame_count,
    )

    return AudioMetrics(
        duration_seconds=round(duration_seconds, 3),
        rms=round(rms, 2),
        peak=peak,
        silence_ratio=round(silence_ratio, 3),
    )


def _get_silero_vad_model() -> Any:
    global _silero_vad_model

    if _silero_vad_model is not None:
        return _silero_vad_model

    try:
        from silero_vad import load_silero_vad
    except Exception as exc:
        logger.exception("silero-vad 패키지 import에 실패했습니다.")
        raise STTModelException(
            message="Silero VAD 패키지가 설치되어 있지 않거나 import할 수 없습니다.",
            data={"detail": str(exc), "install": "pip install silero-vad"},
        ) from exc

    try:
        _silero_vad_model = load_silero_vad()
    except Exception as exc:
        logger.exception("Silero VAD 모델 로드에 실패했습니다.")
        raise STTModelException(
            message="Silero VAD 모델 로드에 실패했습니다.",
            data={"detail": str(exc)},
        ) from exc

    return _silero_vad_model


def _get_silero_speech_timestamps(pcm: bytes, sample_rate: int) -> list[dict[str, int]]:
    if not pcm:
        return []

    try:
        import torch
        from silero_vad import get_speech_timestamps
    except Exception as exc:
        logger.exception("Silero VAD 실행을 위한 패키지 import에 실패했습니다.")
        raise STTModelException(
            message="Silero VAD 실행 환경을 사용할 수 없습니다.",
            data={"detail": str(exc), "install": "pip install silero-vad torch"},
        ) from exc

    int16_audio = torch.frombuffer(bytearray(pcm), dtype=torch.int16)
    float_audio = int16_audio.to(torch.float32) / 32768.0

    try:
        timestamps = get_speech_timestamps(
            float_audio,
            _get_silero_vad_model(),
            threshold=SILERO_VAD_THRESHOLD,
            sampling_rate=sample_rate,
            min_speech_duration_ms=SILERO_MIN_SPEECH_DURATION_MS,
            min_silence_duration_ms=SILERO_MIN_SILENCE_DURATION_MS,
            speech_pad_ms=VAD_PADDING_MS,
        )
    except Exception as exc:
        logger.exception("Silero VAD 추론에 실패했습니다.")
        raise STTModelException(
            message="Silero VAD 추론에 실패했습니다.",
            data={"detail": str(exc)},
        ) from exc

    return [
        {"start": int(timestamp["start"]), "end": int(timestamp["end"])}
        for timestamp in timestamps
    ]


def _calculate_silero_silence_ratio(
    speech_timestamps: list[dict[str, int]],
    total_samples: int,
) -> float:
    if total_samples <= 0:
        return 1.0

    speech_samples = sum(
        max(0, min(timestamp["end"], total_samples) - max(timestamp["start"], 0))
        for timestamp in speech_timestamps
    )
    speech_ratio = min(1.0, speech_samples / total_samples)
    return 1.0 - speech_ratio


def _trim_silence_with_vad(
    pcm: bytes,
    sample_rate: int,
    speech_timestamps: list[dict[str, int]],
) -> tuple[bytes, bool]:
    if not speech_timestamps:
        return pcm, False

    total_samples = len(pcm) // TARGET_SAMPLE_WIDTH
    trim_start_sample = max(0, speech_timestamps[0]["start"])
    trim_end_sample = min(total_samples, speech_timestamps[-1]["end"])

    if trim_start_sample >= trim_end_sample:
        return pcm, False

    trim_start = trim_start_sample * TARGET_SAMPLE_WIDTH
    trim_end = trim_end_sample * TARGET_SAMPLE_WIDTH

    return pcm[trim_start:trim_end], True


def _normalize_pcm(pcm: bytes) -> bytes:
    if not pcm:
        return pcm

    rms = audioop.rms(pcm, TARGET_SAMPLE_WIDTH)
    peak = audioop.max(pcm, TARGET_SAMPLE_WIDTH)
    if rms <= 0 or peak <= 0:
        return pcm

    rms_gain = TARGET_RMS / rms
    peak_gain = MAX_PEAK / peak
    gain = min(rms_gain, peak_gain)

    if not math.isfinite(gain) or gain <= 0:
        return pcm

    return audioop.mul(pcm, TARGET_SAMPLE_WIDTH, gain)


def _validate_audio(metrics: AudioMetrics) -> None:
    if metrics.duration_seconds < MIN_AUDIO_SECONDS:
        raise STTValidationException(
            message="오디오 길이가 너무 짧습니다.",
            data={"duration_seconds": metrics.duration_seconds},
        )

    if metrics.rms < MIN_RMS or metrics.peak <= 0:
        raise STTValidationException(
            message="오디오 신호가 너무 작거나 무음에 가깝습니다.",
            data={"rms": metrics.rms, "peak": metrics.peak},
        )


def _write_temp_wav(pcm: bytes, sample_rate: int) -> str:
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".preprocessed.wav")
    temp_path = temp_file.name

    try:
        with temp_file:
            pass

        with wave.open(temp_path, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(TARGET_SAMPLE_WIDTH)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(pcm)

        return temp_path
    except Exception:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise


def _get_qwen_model_name() -> str:
    """환경 설정에 지정된 Qwen3-ASR 모델명을 가져옵니다."""
    return settings.qwen3_asr_model


def _get_qwen_language() -> str | None:
    """
    Qwen3-ASR에 강제할 인식 언어를 가져옵니다.

    빈 문자열이면 모델의 자동 언어 감지를 사용합니다.
    현재 서비스는 한국어 대화를 전제로 하므로 기본값은 Korean입니다.
    """
    language = settings.qwen3_asr_language

    if not language or not language.strip():
        return None

    return language.strip()


def _get_qwen_context() -> str:
    """Qwen3-ASR에 함께 전달할 인식 힌트 문맥을 가져옵니다."""
    return settings.qwen3_asr_context or ""


def _resolve_device_config() -> tuple[Any, str]:
    """
    Qwen3-ASR 모델을 실행할 torch dtype과 device를 결정합니다.

    CUDA가 잡히면 GPU를 사용하고, CUDA가 없을 때는 설정값에 따라 CPU fallback 또는
    명시적인 에러를 발생시킵니다.
    """
    try:
        import torch
    except Exception as exc:
        logger.exception("Qwen3-ASR 실행을 위한 torch import에 실패했습니다.")
        raise STTModelException(
            message="STT 모델 실행 환경을 사용할 수 없습니다.",
            data={"detail": str(exc)},
        ) from exc

    if torch.cuda.is_available():
        logger.info("Qwen3-ASR이 cuda:0을 사용합니다: %s", torch.cuda.get_device_name(0))
        return torch.bfloat16, "cuda:0"

    if settings.qwen3_asr_require_cuda:
        raise STTModelException(
            message="Qwen3-ASR 실행에 CUDA GPU가 필요하지만 사용할 수 없습니다.",
            data={
                "cuda_available": False,
                "torch_version": torch.__version__,
            },
        )

    logger.info("Qwen3-ASR이 CPU를 사용합니다.")
    return torch.float32, "cpu"


def _load_qwen3_asr_model() -> Any:
    """
    Qwen3-ASR 모델을 프로세스당 한 번 로드합니다.

    모델 로드는 비용이 크므로 요청마다 새로 만들지 않고 전역 캐시에 저장합니다.
    """
    try:
        from qwen_asr import Qwen3ASRModel
    except Exception as exc:
        logger.exception("qwen_asr 패키지 import에 실패했습니다.")
        raise STTModelException(
            message="Qwen3-ASR 패키지가 설치되어 있지 않거나 import할 수 없습니다.",
            data={"detail": str(exc), "install": "pip install -U qwen-asr"},
        ) from exc

    dtype, device_map = _resolve_device_config()
    model_name = _get_qwen_model_name()
    logger.info("Qwen3-ASR 모델을 로드합니다: %s", model_name)

    try:
        return Qwen3ASRModel.from_pretrained(
            model_name,
            dtype=dtype,
            device_map=device_map,
            max_inference_batch_size=1,
            max_new_tokens=256,
        )
    except Exception as exc:
        logger.exception("Qwen3-ASR 모델 로드에 실패했습니다.")
        raise STTModelException(
            message="Qwen3-ASR 모델 로드에 실패했습니다.",
            data={"detail": str(exc), "model": model_name},
        ) from exc


async def get_qwen3_asr_model() -> Any:
    """
    비동기 요청 환경에서 Qwen3-ASR 모델 싱글톤을 안전하게 반환합니다.

    여러 요청이 동시에 처음 들어와도 lock으로 모델 로드를 한 번만 수행합니다.
    """
    global _model

    if _model is not None:
        return _model

    async with _model_lock:
        if _model is None:
            _model = await asyncio.to_thread(_load_qwen3_asr_model)

    return _model


def _extract_transcription_text(results: Any) -> str:
    """
    qwen-asr 결과 객체에서 실제 텍스트만 안전하게 추출합니다.

    패키지 버전에 따라 결과가 객체, dict, list 형태로 올 수 있어 가능한 형태를
    순서대로 확인합니다.
    """
    if not results:
        return ""

    first_result = results[0] if isinstance(results, list) else results
    text = getattr(first_result, "text", None)

    if isinstance(text, str):
        return text.strip()

    if isinstance(first_result, dict):
        dict_text = first_result.get("text")
        if isinstance(dict_text, str):
            return dict_text.strip()

    return str(first_result).strip()


def _extract_transcription_language(results: Any) -> str:
    """qwen-asr 결과 객체에서 모델이 반환한 언어명을 추출합니다."""
    if not results:
        return ""

    first_result = results[0] if isinstance(results, list) else results
    language = getattr(first_result, "language", None)

    if isinstance(language, str):
        return language.strip()

    if isinstance(first_result, dict):
        dict_language = first_result.get("language")
        if isinstance(dict_language, str):
            return dict_language.strip()

    return ""


def _is_valid_korean_transcription(text: str) -> bool:
    """
    한국어 서비스 화면에 표시할 STT 결과인지 확인합니다.

    짧은 무음/잡음 입력에서 모델이 다른 언어로 환각하는 경우가 있어 한글 포함 여부를
    최종적으로 한 번 더 확인합니다.
    """
    return bool(HANGUL_PATTERN.search(text))


def _run_transcription(model: Any, file_path: str) -> str:
    """Qwen3-ASR 모델에 WAV 파일 경로를 전달해 STT를 수행합니다."""
    results = model.transcribe(
        audio=file_path,
        context=_get_qwen_context(),
        language=_get_qwen_language(),
    )
    language = _extract_transcription_language(results)
    text = _extract_transcription_text(results)
    logger.info("Qwen3-ASR 변환 완료: language=%s text=%s", language or "-", text)

    if text and not _is_valid_korean_transcription(text):
        logger.warning("한국어가 아닌 STT 결과를 폐기합니다: %s", text)
        return ""

    return text


async def transcribe_audio(file_path: str) -> str:
    """업로드된 WAV 파일을 전처리한 뒤 Qwen3-ASR로 변환합니다."""
    preprocessed_path: str | None = None

    try:
        preprocess_result = await asyncio.to_thread(preprocess_for_stt, file_path)
        preprocessed_path = preprocess_result.file_path

        model = await get_qwen3_asr_model()
        return await asyncio.to_thread(_run_transcription, model, preprocessed_path)
    except STTModelException:
        raise
    except STTValidationException:
        raise
    except Exception as exc:
        logger.exception("Qwen3-ASR 추론에 실패했습니다.")
        raise STTModelException(
            message="오디오 STT 변환에 실패했습니다.",
            data={"detail": str(exc)},
        ) from exc
    finally:
        if preprocessed_path and os.path.exists(preprocessed_path):
            os.remove(preprocessed_path)
            logger.info("전처리 WAV 임시 파일 삭제: %s", preprocessed_path)


async def transcribe_audio_raw(file_path: str) -> str:
    """업로드된 WAV 파일을 전처리 없이 Qwen3-ASR로 변환합니다."""
    try:
        model = await get_qwen3_asr_model()
        return await asyncio.to_thread(_run_transcription, model, file_path)
    except STTModelException:
        raise
    except Exception as exc:
        logger.exception("원본 오디오 Qwen3-ASR 추론에 실패했습니다.")
        raise STTModelException(
            message="원본 오디오 STT 변환에 실패했습니다.",
            data={"detail": str(exc)},
        ) from exc
