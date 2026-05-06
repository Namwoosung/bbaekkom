import logging
from threading import Lock
from typing import Any

import numpy as np
from fastapi import UploadFile
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.exceptions import VisionModelException
from app.domains.vision_detector.schemas import (
    ObjectCandidateExtractionData,
    ObjectCandidateExtractionResponse,
)
from app.domains.vision_detector.service import (
    _build_candidates,
    _load_image,
    _read_upload_image,
    _resize_image,
)

logger = logging.getLogger(__name__)

_fastsam_model: Any | None = None
_fastsam_model_lock = Lock()
_fastsam_inference_lock = Lock()


async def extract_fastsam_object_candidates(file: UploadFile) -> ObjectCandidateExtractionResponse:
    image_bytes = await _read_upload_image(file)
    image = _load_image(image_bytes)
    original_width, original_height = image.size
    resized_image = _resize_image(image, settings.vision_detector_image_size)

    candidates = await run_in_threadpool(
        _detect_and_build_fastsam_candidates,
        resized_image,
        original_width,
        original_height,
    )

    return ObjectCandidateExtractionResponse(
        status=200,
        message="FAST SAM object candidate extraction succeeded",
        data=ObjectCandidateExtractionData(
            imageWidth=resized_image.width,
            imageHeight=resized_image.height,
            originalImageWidth=original_width,
            originalImageHeight=original_height,
            model=settings.vision_detector_fastsam_model,
            candidates=candidates,
        ),
    )


def _detect_and_build_fastsam_candidates(
    image,
    original_width: int,
    original_height: int,
):
    with _fastsam_inference_lock:
        detections = _predict_fastsam_candidates(image)
        return _build_candidates(image, detections, original_width, original_height)


def _predict_fastsam_candidates(image):
    model = _get_fastsam_model()
    predict_kwargs: dict[str, Any] = {
        "source": np.array(image),
        "imgsz": settings.vision_detector_image_size,
        "conf": settings.vision_detector_fastsam_confidence_threshold,
        "iou": settings.vision_detector_fastsam_iou_threshold,
        "retina_masks": True,
        "verbose": False,
    }
    if settings.vision_detector_device:
        predict_kwargs["device"] = settings.vision_detector_device

    try:
        results = model.predict(**predict_kwargs)
    except Exception as exc:
        logger.exception("FAST SAM inference failed.")
        raise VisionModelException(
            message="FAST SAM object candidate extraction failed.",
            data={"model": settings.vision_detector_fastsam_model},
        ) from exc

    if not results:
        return None
    return results[0]


def _get_fastsam_model():
    global _fastsam_model

    if _fastsam_model is not None:
        return _fastsam_model

    with _fastsam_model_lock:
        if _fastsam_model is not None:
            return _fastsam_model

        try:
            from ultralytics import FastSAM

            _fastsam_model = FastSAM(settings.vision_detector_fastsam_model)
            return _fastsam_model
        except Exception as exc:
            logger.exception("FAST SAM model loading failed.")
            raise VisionModelException(
                message="FAST SAM model could not be loaded.",
                data={"model": settings.vision_detector_fastsam_model},
            ) from exc
