import logging
from threading import Lock
from typing import Any

import numpy as np
from fastapi import UploadFile
from PIL import Image
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.exceptions import VisionModelException
from app.domains.vision_detector.schemas import (
    ObjectCandidate,
    ObjectCandidateExtractionData,
    ObjectCandidateExtractionResponse,
)
from app.domains.vision_detector.service import (
    _build_box_candidates,
    _load_image,
    _read_upload_image,
    _resize_image,
)

logger = logging.getLogger(__name__)

_rtdetr_model: Any | None = None
_rtdetr_model_lock = Lock()
_rtdetr_inference_lock = Lock()


async def extract_rtdetr_object_candidates(file: UploadFile) -> ObjectCandidateExtractionResponse:
    image_bytes = await _read_upload_image(file)
    image = _load_image(image_bytes)
    original_width, original_height = image.size
    resized_image = _resize_image(image, settings.vision_detector_image_size)

    candidates = await run_in_threadpool(
        _detect_and_build_rtdetr_candidates,
        resized_image,
        original_width,
        original_height,
    )

    return ObjectCandidateExtractionResponse(
        status=200,
        message="RT-DETR object candidate extraction succeeded",
        data=ObjectCandidateExtractionData(
            imageWidth=resized_image.width,
            imageHeight=resized_image.height,
            originalImageWidth=original_width,
            originalImageHeight=original_height,
            model=settings.vision_detector_rtdetr_model,
            candidates=candidates,
        ),
    )


def _detect_and_build_rtdetr_candidates(
    image: Image.Image,
    original_width: int,
    original_height: int,
) -> list[ObjectCandidate]:
    with _rtdetr_inference_lock:
        detections = _predict_rtdetr_candidates(image)
        return _build_box_candidates(image, detections, original_width, original_height)


def _predict_rtdetr_candidates(image: Image.Image):
    model = _get_rtdetr_model()
    predict_kwargs: dict[str, Any] = {
        "source": np.array(image),
        "imgsz": settings.vision_detector_image_size,
        "conf": settings.vision_detector_rtdetr_confidence_threshold,
        "verbose": False,
    }
    if settings.vision_detector_device:
        predict_kwargs["device"] = settings.vision_detector_device

    try:
        results = model.predict(**predict_kwargs)
    except Exception as exc:
        logger.exception("RT-DETR inference failed.")
        raise VisionModelException(
            message="RT-DETR object candidate extraction failed.",
            data={"model": settings.vision_detector_rtdetr_model},
        ) from exc

    if not results:
        return None
    return results[0]


def _get_rtdetr_model():
    global _rtdetr_model

    if _rtdetr_model is not None:
        return _rtdetr_model

    with _rtdetr_model_lock:
        if _rtdetr_model is not None:
            return _rtdetr_model

        try:
            from ultralytics import RTDETR

            _rtdetr_model = RTDETR(settings.vision_detector_rtdetr_model)
            return _rtdetr_model
        except Exception as exc:
            logger.exception("RT-DETR model loading failed.")
            raise VisionModelException(
                message="RT-DETR model could not be loaded.",
                data={"model": settings.vision_detector_rtdetr_model},
            ) from exc
