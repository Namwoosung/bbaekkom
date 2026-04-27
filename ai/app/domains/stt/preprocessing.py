import audioop
import logging
import math
import os
import tempfile
import wave
from dataclasses import asdict, dataclass
from typing import Any

from app.core.exceptions import STTModelException, STTValidationException

logger = logging.getLogger(__name__)

_silero_vad_model: Any | None = None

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
LOW_SPEECH_RMS_THRESHOLD = 1_200.0
LOW_SPEECH_TARGET_RMS = 2_200.0
LOW_SPEECH_MAX_GAIN = 2.5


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
    Qwen3-ASR 입력을 위한 오디오 전처리 파이프라인입니다.

    처리 순서:
    1. WAV PCM을 mono/16kHz/16-bit로 통일
    2. duration, RMS, peak, silence ratio 측정
    3. Silero VAD로 앞뒤 무음 제거
    4. Silero VAD 음성 구간 중 RMS가 낮은 구간만 선별적으로 gain 적용
    5. RMS/peak 기준 볼륨 정규화
    6. 전처리된 임시 WAV 파일 생성
    """
    pcm, sample_rate = _load_wav_as_mono_16k_pcm(file_path)
    input_speech_timestamps = _get_silero_speech_timestamps(pcm, sample_rate)
    input_metrics = _measure_metrics(pcm, sample_rate, input_speech_timestamps)
    _validate_audio(input_metrics)

    trimmed_pcm, speech_detected, trim_start_sample = _trim_silence_with_vad(
        pcm,
        input_speech_timestamps,
    )
    trimmed_speech_timestamps = _shift_speech_timestamps(
        input_speech_timestamps,
        trim_start_sample,
        len(trimmed_pcm) // TARGET_SAMPLE_WIDTH,
    )
    boosted_pcm = _boost_low_volume_speech_segments(
        trimmed_pcm,
        trimmed_speech_timestamps,
    )
    normalized_pcm = _normalize_pcm(boosted_pcm)
    output_metrics = _measure_metrics(normalized_pcm, sample_rate, trimmed_speech_timestamps)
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
    speech_timestamps: list[dict[str, int]],
) -> tuple[bytes, bool, int]:
    if not speech_timestamps:
        return pcm, False, 0

    total_samples = len(pcm) // TARGET_SAMPLE_WIDTH
    trim_start_sample = max(0, speech_timestamps[0]["start"])
    trim_end_sample = min(total_samples, speech_timestamps[-1]["end"])

    if trim_start_sample >= trim_end_sample:
        return pcm, False, 0

    trim_start = trim_start_sample * TARGET_SAMPLE_WIDTH
    trim_end = trim_end_sample * TARGET_SAMPLE_WIDTH

    return pcm[trim_start:trim_end], True, trim_start_sample


def _shift_speech_timestamps(
    speech_timestamps: list[dict[str, int]],
    sample_offset: int,
    total_samples: int,
) -> list[dict[str, int]]:
    shifted_timestamps: list[dict[str, int]] = []

    for timestamp in speech_timestamps:
        start = max(0, min(total_samples, timestamp["start"] - sample_offset))
        end = max(start, min(total_samples, timestamp["end"] - sample_offset))

        if end > start:
            shifted_timestamps.append({"start": start, "end": end})

    return shifted_timestamps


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


def _boost_low_volume_speech_segments(
    pcm: bytes,
    speech_timestamps: list[dict[str, int]],
) -> bytes:
    if not pcm or not speech_timestamps:
        return pcm

    chunks: list[bytes] = []
    cursor = 0
    total_samples = len(pcm) // TARGET_SAMPLE_WIDTH

    for timestamp in speech_timestamps:
        start_sample = max(0, min(total_samples, timestamp["start"]))
        end_sample = max(start_sample, min(total_samples, timestamp["end"]))
        start_byte = start_sample * TARGET_SAMPLE_WIDTH
        end_byte = end_sample * TARGET_SAMPLE_WIDTH

        if cursor < start_byte:
            chunks.append(pcm[cursor:start_byte])

        segment = pcm[start_byte:end_byte]
        chunks.append(_boost_segment_if_quiet(segment))
        cursor = end_byte

    if cursor < len(pcm):
        chunks.append(pcm[cursor:])

    return b"".join(chunks)


def _boost_segment_if_quiet(segment: bytes) -> bytes:
    if not segment:
        return segment

    rms = audioop.rms(segment, TARGET_SAMPLE_WIDTH)
    peak = audioop.max(segment, TARGET_SAMPLE_WIDTH)
    if rms <= 0 or peak <= 0 or rms >= LOW_SPEECH_RMS_THRESHOLD:
        return segment

    rms_gain = LOW_SPEECH_TARGET_RMS / rms
    peak_gain = MAX_PEAK / peak
    gain = min(LOW_SPEECH_MAX_GAIN, rms_gain, peak_gain)

    if not math.isfinite(gain) or gain <= 1.0:
        return segment

    return audioop.mul(segment, TARGET_SAMPLE_WIDTH, gain)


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
