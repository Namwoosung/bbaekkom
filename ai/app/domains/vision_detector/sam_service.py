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
    _build_candidates,
    _load_image,
    _read_upload_image,
    _resize_image,
)

logger = logging.getLogger(__name__)

_sam_model: Any | None = None
_sam_model_lock = Lock()
_sam_inference_lock = Lock()


async def extract_sam_object_candidates(file: UploadFile) -> ObjectCandidateExtractionResponse:
    image_bytes = await _read_upload_image(file)
    image = _load_image(image_bytes)
    original_width, original_height = image.size
    resized_image = _resize_image(image, settings.vision_detector_image_size)

    candidates = await run_in_threadpool(
        _detect_and_build_sam_candidates,
        resized_image,
        original_width,
        original_height,
    )

    return ObjectCandidateExtractionResponse(
        status=200,
        message="SAM object candidate extraction succeeded",
        data=ObjectCandidateExtractionData(
            imageWidth=resized_image.width,
            imageHeight=resized_image.height,
            originalImageWidth=original_width,
            originalImageHeight=original_height,
            model=settings.vision_detector_sam_model,
            candidates=candidates,
        ),
    )


def _detect_and_build_sam_candidates(
    image: Image.Image,
    original_width: int,
    original_height: int,
) -> list[ObjectCandidate]:
    with _sam_inference_lock:
        detections = _predict_sam_candidates(image)
        return _build_candidates(image, detections, original_width, original_height)


def _predict_sam_candidates(image: Image.Image):
    model = _get_sam_model()
    predict_kwargs: dict[str, Any] = {
        "source": np.array(image),
        "points": [[image.width / 2, image.height / 2]],
        "labels": [1],
        "verbose": False,
    }
    if settings.vision_detector_device:
        predict_kwargs["device"] = settings.vision_detector_device

    try:
        results = model.predict(**predict_kwargs)
    except Exception as exc:
        logger.exception("SAM inference failed.")
        raise VisionModelException(
            message="SAM object candidate extraction failed.",
            data={"model": settings.vision_detector_sam_model},
        ) from exc

    if not results:
        return None
    return results[0]


def _get_sam_model():
    global _sam_model

    if _sam_model is not None:
        return _sam_model

    with _sam_model_lock:
        if _sam_model is not None:
            return _sam_model

        try:
            from ultralytics import SAM

            _sam_model = SAM(settings.vision_detector_sam_model)
            return _sam_model
        except Exception as exc:
            logger.exception("SAM model loading failed.")
            raise VisionModelException(
                message="SAM model could not be loaded.",
                data={"model": settings.vision_detector_sam_model},
            ) from exc
