import asyncio
import base64
import io
import json
import logging
from threading import Lock
from typing import Any

import numpy as np
import requests
import torch
from fastapi import UploadFile
from PIL import Image
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.exceptions import LLMException, VisionModelException
from app.domains.vision_detector.schemas import (
    BoundingBox,
    ObjectCandidate,
    ObjectCandidateExtractionData,
    ObjectCandidateExtractionResponse,
)
from app.domains.vision_detector.service import (
    _calculate_center_score,
    _calculate_size_score,
    _clamp_int,
    _create_cutout_image,
    _load_image,
    _read_upload_image,
    _resize_image,
    _scale_bounding_box,
)

logger = logging.getLogger(__name__)

VLM_REQUEST_TIMEOUT_SECONDS = 60
VLM_IMAGE_MAX_SIDE = 768
VLM_IMAGE_MIN_SIDE = 384
VLM_IMAGE_MAX_BYTES = 55 * 1024
VLM_IMAGE_JPEG_QUALITY = 90

_grounding_dino_processor: Any | None = None
_grounding_dino_model: Any | None = None
_grounding_dino_lock = Lock()
_grounding_dino_inference_lock = Lock()


async def extract_vlm_grounding_dino_object_candidates(
    file: UploadFile,
) -> ObjectCandidateExtractionResponse:
    image_bytes = await _read_upload_image(file)
    image = _load_image(image_bytes)
    original_width, original_height = image.size
    resized_image = _resize_image(image, settings.vision_detector_image_size)

    prompt, vlm_debug = await _describe_center_object_for_prompt(resized_image)
    candidates, grounding_dino_debug = await run_in_threadpool(
        _detect_grounded_candidates,
        resized_image,
        original_width,
        original_height,
        prompt,
    )

    return ObjectCandidateExtractionResponse(
        status=200,
        message="VLM Grounding DINO object candidate extraction succeeded",
        data=ObjectCandidateExtractionData(
            imageWidth=resized_image.width,
            imageHeight=resized_image.height,
            originalImageWidth=original_width,
            originalImageHeight=original_height,
            model=f"{settings.vision_detector_vlm_model} + {settings.vision_detector_grounding_dino_model}",
            candidates=candidates,
            vlm=vlm_debug,
            groundingDino=grounding_dino_debug,
        ),
    )


async def extract_object_grounding_dino_candidates(
    file: UploadFile,
) -> ObjectCandidateExtractionResponse:
    image_bytes = await _read_upload_image(file)
    image = _load_image(image_bytes)
    original_width, original_height = image.size
    resized_image = _resize_image(image, settings.vision_detector_image_size)
    prompt = "object."

    candidates, grounding_dino_debug = await run_in_threadpool(
        _detect_grounded_candidates,
        resized_image,
        original_width,
        original_height,
        prompt,
    )

    return ObjectCandidateExtractionResponse(
        status=200,
        message="Grounding DINO object prompt candidate extraction succeeded",
        data=ObjectCandidateExtractionData(
            imageWidth=resized_image.width,
            imageHeight=resized_image.height,
            originalImageWidth=original_width,
            originalImageHeight=original_height,
            model=settings.vision_detector_grounding_dino_model,
            candidates=candidates,
            groundingDino=grounding_dino_debug,
        ),
    )


async def _describe_center_object_for_prompt(image: Image.Image) -> tuple[str, dict[str, Any]]:
    if not settings.gms_key:
        raise LLMException(message="GMS API key is not configured.")

    payload = _build_vlm_payload(image)
    body_text = await asyncio.to_thread(_post_vlm_payload, payload)
    prompt, raw_texts = _extract_center_object_prompt(body_text)
    logger.info("VLM center object prompt: %s", prompt)
    return prompt, {
        "model": settings.vision_detector_vlm_model,
        "rawTexts": raw_texts,
        "prompt": prompt,
    }


def _build_vlm_payload(image: Image.Image) -> dict[str, Any]:
    image_bytes = _encode_vlm_image(image)
    encoded_image = base64.b64encode(image_bytes).decode("utf-8")
    text_prompt = (
        "Look at the image and identify the single main physical object closest to the image center. "
        "Return only 1 to 3 short English noun phrases that a grounded object detector can use. "
        "Use lowercase, comma-separated text. Do not include explanations, positions, colors unless needed. "
        "Examples: notebook, book, toy, stuffed animal"
    )

    return {
        "contents": [
            {
                "parts": [
                    {"text": text_prompt},
                    {
                        "inline_data": {
                            "mime_type": "image/jpeg",
                            "data": encoded_image,
                        }
                    },
                ]
            }
        ]
    }


def _encode_vlm_image(image: Image.Image) -> bytes:
    max_side = VLM_IMAGE_MAX_SIDE
    quality = VLM_IMAGE_JPEG_QUALITY
    last_image_bytes = b""

    while max_side >= VLM_IMAGE_MIN_SIDE:
        prepared = image.copy()
        prepared.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        prepared = prepared.convert("RGB")

        while quality >= 70:
            buffer = io.BytesIO()
            prepared.save(buffer, format="JPEG", quality=quality, optimize=True)
            image_bytes = buffer.getvalue()
            last_image_bytes = image_bytes
            if len(image_bytes) <= VLM_IMAGE_MAX_BYTES:
                return image_bytes
            quality -= 10

        max_side = int(max_side * 0.75)
        quality = VLM_IMAGE_JPEG_QUALITY

    return last_image_bytes


def _post_vlm_payload(payload: dict[str, Any]) -> str:
    logger.info(
        "VLM Grounding DINO prompt request - url: %s, hasContents: %s, parts: %s",
        _build_vlm_url(),
        bool(payload.get("contents")),
        len(payload.get("contents", [{}])[0].get("parts", [])) if payload.get("contents") else 0,
    )
    response = requests.post(
        _build_vlm_url(),
        json=payload,
        headers={
            "Accept": "application/json",
            "x-goog-api-key": settings.gms_key,
        },
        timeout=VLM_REQUEST_TIMEOUT_SECONDS,
    )

    body_text = response.text
    if response.status_code >= 400:
        raise LLMException(
            message="Failed to call VLM for center object prompt.",
            data={"status_code": response.status_code, "body": body_text},
        )
    if not body_text.strip():
        raise LLMException(message="VLM response body is empty.")
    return body_text


def _build_vlm_url() -> str:
    return (
        f"{settings.gms_gemini_base_url.rstrip('/')}/"
        f"{settings.vision_detector_vlm_model}:generateContent"
    )


def _extract_center_object_prompt(body_text: str) -> tuple[str, list[str]]:
    try:
        response_json = json.loads(body_text)
    except json.JSONDecodeError as exc:
        raise LLMException(
            message="VLM response body is not valid JSON.",
            data={"body_preview": body_text[:1000]},
        ) from exc

    texts: list[str] = []
    for candidate in response_json.get("candidates", []):
        content = candidate.get("content", {})
        for part in content.get("parts", []):
            text = part.get("text")
            if isinstance(text, str) and text.strip():
                texts.append(text.strip())

    if not texts:
        raise LLMException(
            message="VLM response does not contain text.",
            data={"response": response_json},
        )

    prompt = texts[0].splitlines()[0].strip().strip("\"'`")
    prompt = prompt.replace(";", ",")
    phrases = [
        _normalize_prompt_phrase(phrase)
        for phrase in prompt.split(",")
        if _normalize_prompt_phrase(phrase)
    ]
    if not phrases:
        raise LLMException(
            message="VLM did not return a usable object prompt.",
            data={"text": texts[0]},
        )

    return ". ".join(phrases[:3]) + ".", texts


def _normalize_prompt_phrase(phrase: str) -> str:
    allowed = []
    for char in phrase.lower().strip():
        if char.isalnum() or char in {" ", "-", "_"}:
            allowed.append(char)
    return " ".join("".join(allowed).split())


def _detect_grounded_candidates(
    image: Image.Image,
    original_width: int,
    original_height: int,
    prompt: str,
) -> tuple[list[ObjectCandidate], dict[str, Any]]:
    with _grounding_dino_inference_lock:
        processor, model, device = _get_grounding_dino()
        try:
            inputs = processor(images=image, text=prompt, return_tensors="pt").to(device)
            with torch.no_grad():
                outputs = model(**inputs)
            results = processor.post_process_grounded_object_detection(
                outputs,
                input_ids=inputs.input_ids,
                threshold=settings.vision_detector_grounding_dino_box_threshold,
                text_threshold=settings.vision_detector_grounding_dino_text_threshold,
                target_sizes=[(image.height, image.width)],
            )
        except Exception as exc:
            logger.exception("Grounding DINO inference failed.")
            raise VisionModelException(
                message="Grounding DINO object candidate extraction failed.",
                data={
                    "model": settings.vision_detector_grounding_dino_model,
                    "prompt": prompt,
                },
            ) from exc

        if not results:
            return [], _build_grounding_dino_debug(prompt, [])
        return _build_grounded_candidates(
            image=image,
            result=results[0],
            original_width=original_width,
            original_height=original_height,
            fallback_prompt=prompt,
        )


def _get_grounding_dino():
    global _grounding_dino_processor, _grounding_dino_model

    if _grounding_dino_processor is not None and _grounding_dino_model is not None:
        return _grounding_dino_processor, _grounding_dino_model, _get_torch_device()

    with _grounding_dino_lock:
        if _grounding_dino_processor is not None and _grounding_dino_model is not None:
            return _grounding_dino_processor, _grounding_dino_model, _get_torch_device()

        try:
            from transformers import AutoModelForZeroShotObjectDetection, AutoProcessor

            device = _get_torch_device()
            _grounding_dino_processor = AutoProcessor.from_pretrained(
                settings.vision_detector_grounding_dino_model
            )
            _grounding_dino_model = AutoModelForZeroShotObjectDetection.from_pretrained(
                settings.vision_detector_grounding_dino_model
            ).to(device)
            _grounding_dino_model.eval()
            return _grounding_dino_processor, _grounding_dino_model, device
        except Exception as exc:
            logger.exception("Grounding DINO model loading failed.")
            raise VisionModelException(
                message="Grounding DINO model could not be loaded.",
                data={"model": settings.vision_detector_grounding_dino_model},
            ) from exc


def _get_torch_device() -> str:
    configured_device = settings.vision_detector_device.strip()
    if configured_device:
        if configured_device.isdigit():
            return f"cuda:{configured_device}"
        return configured_device
    return "cuda" if torch.cuda.is_available() else "cpu"


def _build_grounded_candidates(
    image: Image.Image,
    result: dict[str, Any],
    original_width: int,
    original_height: int,
    fallback_prompt: str,
) -> tuple[list[ObjectCandidate], dict[str, Any]]:
    boxes = result.get("boxes")
    scores = result.get("scores")
    labels = result.get("text_labels") or result.get("labels") or []
    if boxes is None or scores is None or len(boxes) == 0:
        return [], _build_grounding_dino_debug(fallback_prompt, [])

    box_array = boxes.detach().cpu().numpy()
    score_array = scores.detach().cpu().numpy()
    ordered_indices = _sort_grounded_indices(box_array, score_array, image.width, image.height)
    ordered_indices = ordered_indices[: max(1, settings.vision_detector_max_candidates)]

    candidates: list[ObjectCandidate] = []
    detections: list[dict[str, Any]] = []
    for index in ordered_indices:
        bounding_box = _extract_grounded_bounding_box(box_array[index], image.width, image.height)
        original_bounding_box = _scale_bounding_box(
            bounding_box,
            source_width=image.width,
            source_height=image.height,
            target_width=original_width,
            target_height=original_height,
        )
        object_name = _extract_grounded_label(labels, index) or fallback_prompt.rstrip(".")
        confidence = float(max(0.0, min(1.0, score_array[index])))

        detections.append(
            {
                "label": object_name,
                "confidence": round(confidence, 4),
                "boundingBox": bounding_box.model_dump(by_alias=True),
                "originalBoundingBox": original_bounding_box.model_dump(by_alias=True),
            }
        )

        candidates.append(
            ObjectCandidate(
                objectName=object_name,
                confidence=round(confidence, 4),
                boundingBox=bounding_box,
                originalBoundingBox=original_bounding_box,
                cutoutImage=_create_cutout_image(image, bounding_box),
                maskImage=None,
            )
        )

    return candidates, _build_grounding_dino_debug(fallback_prompt, detections)


def _build_grounding_dino_debug(prompt: str, detections: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "model": settings.vision_detector_grounding_dino_model,
        "prompt": prompt,
        "boxThreshold": settings.vision_detector_grounding_dino_box_threshold,
        "textThreshold": settings.vision_detector_grounding_dino_text_threshold,
        "detections": detections,
    }


def _sort_grounded_indices(
    boxes: np.ndarray,
    scores: np.ndarray,
    image_width: int,
    image_height: int,
) -> list[int]:
    image_area = image_width * image_height
    weighted_scores: list[tuple[int, float]] = []
    for index, box in enumerate(boxes):
        x1, y1, x2, y2 = box.tolist()
        center_score = _calculate_center_score(
            x1=x1,
            y1=y1,
            x2=x2,
            y2=y2,
            image_width=image_width,
            image_height=image_height,
        )
        size_score = _calculate_size_score(
            x1=x1,
            y1=y1,
            x2=x2,
            y2=y2,
            image_area=image_area,
        )
        score = (center_score * 0.5) + (float(scores[index]) * 0.4) + (size_score * 0.1)
        weighted_scores.append((index, score))

    return [index for index, _ in sorted(weighted_scores, key=lambda item: item[1], reverse=True)]


def _extract_grounded_bounding_box(
    box: np.ndarray,
    image_width: int,
    image_height: int,
) -> BoundingBox:
    x1, y1, x2, y2 = box.tolist()
    left = _clamp_int(round(x1), 0, image_width - 1)
    top = _clamp_int(round(y1), 0, image_height - 1)
    right = _clamp_int(round(x2), left + 1, image_width)
    bottom = _clamp_int(round(y2), top + 1, image_height)
    return BoundingBox(x=left, y=top, width=right - left, height=bottom - top)


def _extract_grounded_label(labels: Any, index: int) -> str:
    if isinstance(labels, list) and index < len(labels):
        label = labels[index]
        if isinstance(label, str):
            return label.strip()
    return ""
