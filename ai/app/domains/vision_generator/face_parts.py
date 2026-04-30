import json
import logging
from dataclasses import asdict, dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image

from app.core.exceptions import LLMException


logger = logging.getLogger(__name__)
FACE_PART_NAMES = ("left_eye", "right_eye", "nose", "mouth")
SAM_MODEL_ID = "facebook/sam-vit-base"
GROUNDING_DINO_MODEL_ID = "IDEA-Research/grounding-dino-base"
GROUNDING_DINO_PROMPT = "left eye. right eye. eyes. nose. mouth. lips."
ROLE_Z_INDEX = {
    "body": 10,
    "left_eye": 30,
    "right_eye": 30,
    "nose": 32,
    "mouth": 35,
}


@dataclass(frozen=True)
class BoundingBox:
    x: int
    y: int
    width: int
    height: int


@dataclass(frozen=True)
class FacePartPosition:
    x: int
    y: int
    x_percent: float
    y_percent: float
    bbox: BoundingBox


@dataclass(frozen=True)
class FacePartImage:
    file_path: str
    file_name: str
    file_size_bytes: int


@dataclass(frozen=True)
class ExtractedFaceAssets:
    face_position: dict[str, FacePartPosition]
    face_parts: dict[str, FacePartImage]
    inpainted_image: FacePartImage
    metadata_path: str
    animation_manifest_path: str


@dataclass(frozen=True)
class _Component:
    bbox: BoundingBox
    area: int
    center_x: float
    center_y: float


@dataclass(frozen=True)
class _GroundedDetection:
    label: str
    role: str
    score: float
    box: BoundingBox


def extract_face_assets(
    image_path: str | Path,
    output_root: str | Path,
) -> ExtractedFaceAssets:
    source_path = Path(image_path)
    if not source_path.exists():
        raise LLMException(
            message="얼굴 파츠를 추출할 생성 이미지 파일을 찾을 수 없습니다.",
            data={"image_path": str(source_path)},
        )

    try:
        return _extract_face_assets_with_grounded_sam(source_path, output_root)
    except Exception:
        logger.warning(
            "GroundingDINO/SAM/LaMa face extraction failed. Falling back to OpenCV extraction.",
            exc_info=True,
        )
        return _extract_face_assets_with_opencv(source_path, output_root)


def _extract_face_assets_with_opencv(
    source_path: Path,
    output_root: str | Path,
) -> ExtractedFaceAssets:
    image = Image.open(source_path).convert("RGB")
    rgb = np.array(image)
    height, width = rgb.shape[:2]
    object_bbox = _detect_object_bbox(rgb)
    dark_components, accent_components = _detect_face_components(rgb, object_bbox)

    eyes = _select_eye_components(dark_components, object_bbox, width, height)
    lower_face_components = accent_components + dark_components
    nose = _select_nose_component(lower_face_components, eyes, object_bbox, width, height)
    mouth = _select_mouth_component(lower_face_components, eyes, nose, object_bbox, width, height)

    part_masks = _build_part_masks(rgb, eyes, nose, mouth)
    part_masks = _refine_part_masks_with_sam(image, part_masks)
    boxes = {name: _bbox_from_mask(mask) for name, mask in part_masks.items()}
    centers = {
        "left_eye": (eyes[0].center_x, eyes[0].center_y),
        "right_eye": (eyes[1].center_x, eyes[1].center_y),
        "nose": (nose.center_x, nose.center_y),
        "mouth": (mouth.center_x, mouth.center_y),
    }

    output_dir = Path(output_root) / "face_parts" / source_path.stem
    output_dir.mkdir(parents=True, exist_ok=True)

    face_positions = {
        name: _to_position(centers[name], box, width, height)
        for name, box in boxes.items()
    }
    face_parts = {
        name: _save_masked_part_crop(image, part_masks[name], box, output_dir / f"{name}.png")
        for name, box in boxes.items()
    }
    inpainted_image = _save_inpainted_image(
        rgb=rgb,
        part_masks=part_masks,
        output_dir=output_dir,
        output_path=output_dir / "body_inpainted.png",
    )

    animation_manifest_path = output_dir / "animation_manifest.json"
    _save_animation_manifest(
        source_path=source_path,
        image_width=width,
        image_height=height,
        boxes=boxes,
        positions=face_positions,
        inpainted_image=inpainted_image,
        output_path=animation_manifest_path,
    )

    metadata_path = output_dir / "metadata.json"
    metadata = {
        "source_image": str(source_path),
        "face_position": {
            name: _position_to_json(position)
            for name, position in face_positions.items()
        },
        "face_parts": {
            name: asdict(part_image) for name, part_image in face_parts.items()
        },
        "inpainted_image": asdict(inpainted_image),
        "animation_manifest_path": str(animation_manifest_path),
    }
    metadata_path.write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    return ExtractedFaceAssets(
        face_position=face_positions,
        face_parts=face_parts,
        inpainted_image=inpainted_image,
        metadata_path=str(metadata_path),
        animation_manifest_path=str(animation_manifest_path),
    )


def _extract_face_assets_with_grounded_sam(
    source_path: Path,
    output_root: str | Path,
) -> ExtractedFaceAssets:
    image = Image.open(source_path).convert("RGB")
    rgb = np.array(image)
    height, width = rgb.shape[:2]
    detections = _detect_grounded_face_parts(image)
    boxes = _select_grounded_face_boxes(detections, width, height)
    part_masks = _segment_grounded_boxes_with_sam(image, boxes)
    boxes = {name: _bbox_from_mask(mask) for name, mask in part_masks.items()}

    output_dir = Path(output_root) / "face_parts" / source_path.stem
    output_dir.mkdir(parents=True, exist_ok=True)

    face_positions = {
        name: _to_position(
            (
                boxes[name].x + boxes[name].width / 2,
                boxes[name].y + boxes[name].height / 2,
            ),
            box,
            width,
            height,
        )
        for name, box in boxes.items()
    }
    face_parts = {
        name: _save_masked_part_crop(image, part_masks[name], box, output_dir / f"{name}.png")
        for name, box in boxes.items()
    }
    inpainted_image = _save_inpainted_image(
        rgb=rgb,
        part_masks=part_masks,
        output_dir=output_dir,
        output_path=output_dir / "body_inpainted.png",
        prefer_lama=True,
    )

    animation_manifest_path = output_dir / "animation_manifest.json"
    _save_animation_manifest(
        source_path=source_path,
        image_width=width,
        image_height=height,
        boxes=boxes,
        positions=face_positions,
        inpainted_image=inpainted_image,
        output_path=animation_manifest_path,
    )

    metadata_path = output_dir / "metadata.json"
    metadata = {
        "source_image": str(source_path),
        "extraction_method": "grounding_dino_sam_lama",
        "face_position": {
            name: _position_to_json(position)
            for name, position in face_positions.items()
        },
        "face_parts": {
            name: asdict(part_image) for name, part_image in face_parts.items()
        },
        "inpainted_image": asdict(inpainted_image),
        "animation_manifest_path": str(animation_manifest_path),
    }
    metadata_path.write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    return ExtractedFaceAssets(
        face_position=face_positions,
        face_parts=face_parts,
        inpainted_image=inpainted_image,
        metadata_path=str(metadata_path),
        animation_manifest_path=str(animation_manifest_path),
    )


def _detect_object_bbox(rgb: np.ndarray) -> BoundingBox:
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    non_white = np.any(rgb < 245, axis=2)
    non_shadow = gray < 238
    mask = (non_white & non_shadow).astype(np.uint8) * 255
    kernel = np.ones((9, 9), np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)

    components = _connected_components(mask)
    if not components:
        height, width = rgb.shape[:2]
        return BoundingBox(0, 0, width, height)

    largest = max(components, key=lambda component: component.area)
    return _clamp_box(largest.bbox, rgb.shape[1], rgb.shape[0])


def _detect_grounded_face_parts(image: Image.Image) -> list[_GroundedDetection]:
    model, processor, device = _load_grounding_dino()
    inputs = processor(images=image, text=GROUNDING_DINO_PROMPT, return_tensors="pt").to(device)

    import torch

    with torch.no_grad():
        outputs = model(**inputs)

    results = _post_process_grounded_detection(
        processor=processor,
        outputs=outputs,
        input_ids=inputs.input_ids,
        target_sizes=[image.size[::-1]],
        box_threshold=0.22,
        text_threshold=0.18,
    )

    raw_boxes = results.get("boxes", [])
    raw_labels = results.get("text_labels", results.get("labels", []))
    raw_scores = results.get("scores", [])
    if hasattr(raw_boxes, "detach"):
        raw_boxes = raw_boxes.detach().cpu().numpy()
    if hasattr(raw_scores, "detach"):
        raw_scores = raw_scores.detach().cpu().numpy()

    detections: list[_GroundedDetection] = []
    for raw_box, raw_label, raw_score in zip(raw_boxes, raw_labels, raw_scores):
        label = _safe_detection_label(raw_label)
        role = _infer_grounded_face_role(label)
        if role is None:
            continue
        x1, y1, x2, y2 = [int(round(float(value))) for value in raw_box]
        box = _clamp_box(
            BoundingBox(x=x1, y=y1, width=max(1, x2 - x1), height=max(1, y2 - y1)),
            image.width,
            image.height,
        )
        detections.append(
            _GroundedDetection(
                label=label,
                role=role,
                score=float(raw_score),
                box=box,
            )
        )

    if not detections:
        raise LLMException(
            message="GroundingDINO가 얼굴 파츠를 찾지 못했습니다.",
            data={"prompt": GROUNDING_DINO_PROMPT},
        )
    return detections


def _safe_detection_label(raw_label: Any) -> str:
    if isinstance(raw_label, (int, np.integer)):
        return str(raw_label)
    return str(raw_label).strip().lower().replace("_", " ")


def _infer_grounded_face_role(label: str) -> str | None:
    if "eye" in label:
        return "eye"
    if "nose" in label:
        return "nose"
    if "mouth" in label or "lip" in label:
        return "mouth"
    return None


def _select_grounded_face_boxes(
    detections: list[_GroundedDetection],
    image_width: int,
    image_height: int,
) -> dict[str, BoundingBox]:
    eyes = sorted(
        [detection for detection in detections if detection.role == "eye"],
        key=lambda detection: detection.score,
        reverse=True,
    )
    nose = _select_best_grounded_detection(detections, "nose")
    mouth = _select_best_grounded_detection(detections, "mouth")
    if nose is None or mouth is None:
        raise LLMException(
            message="GroundingDINO가 코 또는 입을 안정적으로 찾지 못했습니다.",
            data={"detections": [asdict(detection) for detection in detections]},
        )

    left_eye_box, right_eye_box = _select_grounded_eye_boxes(eyes, image_width, image_height)
    return {
        "left_eye": left_eye_box,
        "right_eye": right_eye_box,
        "nose": nose.box,
        "mouth": mouth.box,
    }


def _select_best_grounded_detection(
    detections: list[_GroundedDetection],
    role: str,
) -> _GroundedDetection | None:
    matches = [detection for detection in detections if detection.role == role]
    if not matches:
        return None
    return max(matches, key=lambda detection: detection.score)


def _select_grounded_eye_boxes(
    detections: list[_GroundedDetection],
    image_width: int,
    image_height: int,
) -> tuple[BoundingBox, BoundingBox]:
    if not detections:
        raise LLMException(message="GroundingDINO가 눈을 찾지 못했습니다.")

    pairs: list[tuple[_GroundedDetection, _GroundedDetection]] = []
    for index, left in enumerate(detections):
        for right in detections[index + 1 :]:
            ordered = tuple(sorted((left, right), key=lambda item: item.box.x + item.box.width / 2))
            dx = abs(
                (ordered[1].box.x + ordered[1].box.width / 2)
                - (ordered[0].box.x + ordered[0].box.width / 2)
            )
            dy = abs(
                (ordered[1].box.y + ordered[1].box.height / 2)
                - (ordered[0].box.y + ordered[0].box.height / 2)
            )
            if dx < image_width * 0.05 or dy > image_height * 0.18:
                continue
            width_ratio = max(ordered[0].box.width, ordered[1].box.width) / max(
                1,
                min(ordered[0].box.width, ordered[1].box.width),
            )
            height_ratio = max(ordered[0].box.height, ordered[1].box.height) / max(
                1,
                min(ordered[0].box.height, ordered[1].box.height),
            )
            if width_ratio > 1.8 or height_ratio > 1.8:
                continue
            if _box_overlap_ratio(ordered[0].box, ordered[1].box) > 0.35:
                continue
            pairs.append(ordered)

    if pairs:
        left, right = max(pairs, key=lambda pair: pair[0].score + pair[1].score)
        return left.box, right.box

    combined = detections[0].box
    half_width = max(1, combined.width // 2)
    eye_width = max(1, int(round(half_width * 0.9)))
    left_box = BoundingBox(
        x=combined.x,
        y=combined.y,
        width=eye_width,
        height=combined.height,
    )
    right_box = BoundingBox(
        x=combined.x + combined.width - eye_width,
        y=combined.y,
        width=eye_width,
        height=combined.height,
    )
    return (
        _clamp_box(left_box, image_width, image_height),
        _clamp_box(right_box, image_width, image_height),
    )


def _box_overlap_ratio(first: BoundingBox, second: BoundingBox) -> float:
    left = max(first.x, second.x)
    top = max(first.y, second.y)
    right = min(first.x + first.width, second.x + second.width)
    bottom = min(first.y + first.height, second.y + second.height)
    if right <= left or bottom <= top:
        return 0.0
    overlap = (right - left) * (bottom - top)
    smaller_area = min(first.width * first.height, second.width * second.height)
    return overlap / max(1, smaller_area)


def _segment_grounded_boxes_with_sam(
    image: Image.Image,
    boxes: dict[str, BoundingBox],
) -> dict[str, np.ndarray]:
    model, processor, device = _load_sam()
    names = list(FACE_PART_NAMES)
    input_boxes = [[_box_to_xyxy(boxes[name]) for name in names]]
    inputs = processor(image, input_boxes=input_boxes, return_tensors="pt").to(device)

    import torch

    with torch.no_grad():
        outputs = model(**inputs)

    masks_tensor = processor.post_process_masks(
        outputs.pred_masks.detach().cpu(),
        inputs["original_sizes"].detach().cpu(),
        inputs["reshaped_input_sizes"].detach().cpu(),
    )[0]
    scores = outputs.iou_scores.detach().cpu().numpy()[0]
    masks = masks_tensor.numpy()

    part_masks: dict[str, np.ndarray] = {}
    for index, name in enumerate(names):
        selected = _select_sam_mask(masks[index], scores[index])
        cleaned = _clean_grounded_sam_mask(
            selected,
            boxes[name],
            image_width=image.width,
            image_height=image.height,
        )
        if cleaned is None:
            raise LLMException(
                message="SAM이 얼굴 파츠 마스크를 안정적으로 만들지 못했습니다.",
                data={"part": name, "box": asdict(boxes[name])},
            )
        part_masks[name] = cleaned
    return part_masks


def _clean_grounded_sam_mask(
    mask: np.ndarray,
    box: BoundingBox,
    image_width: int,
    image_height: int,
) -> np.ndarray | None:
    prompt_box = _expand_box(
        box,
        image_width=image_width,
        image_height=image_height,
        scale_x=1.35,
        scale_y=1.35,
    )
    clipped = (mask.astype(np.uint8) * 255)
    prompt_region = np.zeros((image_height, image_width), dtype=np.uint8)
    prompt_region[
        prompt_box.y : prompt_box.y + prompt_box.height,
        prompt_box.x : prompt_box.x + prompt_box.width,
    ] = 255
    clipped[prompt_region == 0] = 0
    clipped = cv2.morphologyEx(clipped, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    clipped = cv2.morphologyEx(clipped, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))

    components = _connected_components(clipped)
    if not components:
        return None

    box_center_x = box.x + box.width / 2
    box_center_y = box.y + box.height / 2
    best = min(
        components,
        key=lambda component: (
            -component.area,
            abs(component.center_x - box_center_x) + abs(component.center_y - box_center_y),
        ),
    )
    output = np.zeros_like(clipped)
    region = clipped[
        best.bbox.y : best.bbox.y + best.bbox.height,
        best.bbox.x : best.bbox.x + best.bbox.width,
    ]
    output[
        best.bbox.y : best.bbox.y + best.bbox.height,
        best.bbox.x : best.bbox.x + best.bbox.width,
    ][region > 0] = 255
    if int((output > 0).sum()) < 16:
        return None
    return output


def _box_to_xyxy(box: BoundingBox) -> list[int]:
    return [box.x, box.y, box.x + box.width, box.y + box.height]


def _detect_face_components(
    rgb: np.ndarray,
    object_bbox: BoundingBox,
) -> tuple[list[_Component], list[_Component]]:
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    hue = hsv[:, :, 0]
    saturation = hsv[:, :, 1]
    value = hsv[:, :, 2]
    y_grid, x_grid = np.indices(value.shape)

    x1 = object_bbox.x
    y1 = object_bbox.y
    x2 = object_bbox.x + object_bbox.width
    y2 = object_bbox.y + object_bbox.height
    object_region = (x_grid >= x1) & (x_grid <= x2) & (y_grid >= y1) & (y_grid <= y2)

    face_region = object_region & (y_grid <= y1 + int(object_bbox.height * 0.82))
    dark_mask = (
        face_region
        & (value < 95)
        & (saturation > 20)
    ).astype(np.uint8) * 255

    red_or_pink = ((hue <= 35) | (hue >= 160) | ((hue >= 135) & (hue <= 178)))
    colorful_line = (hue >= 85) & (hue <= 130) & (saturation > 70) & (value < 190)
    accent_mask = (
        face_region
        & (red_or_pink | colorful_line)
        & (saturation > 70)
        & (value > 60)
    ).astype(np.uint8) * 255

    dark_mask = cv2.morphologyEx(dark_mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    accent_mask = cv2.morphologyEx(accent_mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))

    return _connected_components(dark_mask), _connected_components(accent_mask)


def _select_eye_components(
    components: list[_Component],
    object_bbox: BoundingBox,
    image_width: int,
    image_height: int,
) -> tuple[_Component, _Component]:
    min_area = max(40, int(image_width * image_height * 0.00012))
    max_area = int(image_width * image_height * 0.04)
    upper_limit = object_bbox.y + object_bbox.height * 0.68
    candidates = [
        component
        for component in components
        if min_area <= component.area <= max_area
        and object_bbox.y <= component.center_y <= upper_limit
    ]

    best_pair: tuple[_Component, _Component] | None = None
    best_score = float("inf")
    for index, left in enumerate(candidates):
        for right in candidates[index + 1 :]:
            if left.center_x == right.center_x:
                continue

            ordered = tuple(sorted((left, right), key=lambda item: item.center_x))
            dx = ordered[1].center_x - ordered[0].center_x
            dy = abs(ordered[0].center_y - ordered[1].center_y)
            if dx < object_bbox.width * 0.08 or dx > object_bbox.width * 0.65:
                continue
            if dy > object_bbox.height * 0.18:
                continue

            area_ratio = max(ordered[0].area, ordered[1].area) / max(
                1, min(ordered[0].area, ordered[1].area)
            )
            if area_ratio > 4.0:
                continue

            center_bias = abs(
                ((ordered[0].center_x + ordered[1].center_x) / 2)
                - (object_bbox.x + object_bbox.width / 2)
            )
            score = dy * 3 + center_bias * 0.4 + abs(area_ratio - 1) * 20
            if score < best_score:
                best_pair = ordered
                best_score = score

    if best_pair:
        return best_pair

    raise LLMException(
        message="생성 이미지에서 양쪽 눈 위치를 찾지 못했습니다.",
        data={"component_count": len(components)},
    )


def _select_nose_component(
    components: list[_Component],
    eyes: tuple[_Component, _Component],
    object_bbox: BoundingBox,
    image_width: int,
    image_height: int,
) -> _Component:
    eye_mid_x = (eyes[0].center_x + eyes[1].center_x) / 2
    eye_mid_y = (eyes[0].center_y + eyes[1].center_y) / 2
    eye_gap = abs(eyes[1].center_x - eyes[0].center_x)
    min_area = max(16, int(image_width * image_height * 0.00003))
    max_area = int(image_width * image_height * 0.015)

    candidates = [
        component
        for component in components
        if min_area <= component.area <= max_area
        and eye_mid_y <= component.center_y <= object_bbox.y + object_bbox.height * 0.68
        and abs(component.center_x - eye_mid_x) <= max(eye_gap * 0.45, object_bbox.width * 0.12)
    ]
    if not candidates:
        raise LLMException(
            message="생성 이미지에서 코 위치를 찾지 못했습니다.",
            data={"component_count": len(components)},
        )

    return min(
        candidates,
        key=lambda component: (
            abs(component.center_x - eye_mid_x) * 1.5
            + abs(component.center_y - (eye_mid_y + object_bbox.height * 0.05))
            + component.bbox.width * 0.25
            + component.area * 0.002
        ),
    )


def _select_mouth_component(
    components: list[_Component],
    eyes: tuple[_Component, _Component],
    nose: _Component,
    object_bbox: BoundingBox,
    image_width: int,
    image_height: int,
) -> _Component:
    eye_mid_x = (eyes[0].center_x + eyes[1].center_x) / 2
    min_area = max(24, int(image_width * image_height * 0.00004))
    candidates = [
        component
        for component in components
        if component.area >= min_area
        and component.center_y >= nose.center_y + max(5, nose.bbox.height * 0.25)
        and component.center_y <= object_bbox.y + object_bbox.height * 0.78
        and abs(component.center_x - eye_mid_x) <= object_bbox.width * 0.35
        and component.bbox.width >= component.bbox.height * 1.15
    ]
    if not candidates:
        raise LLMException(
            message="생성 이미지에서 입 위치를 찾지 못했습니다.",
            data={"component_count": len(components)},
        )

    return max(
        candidates,
        key=lambda component: (
            component.bbox.width * 2
            + component.area * 0.01
            - abs(component.center_x - eye_mid_x)
        ),
    )


def _connected_components(mask: np.ndarray) -> list[_Component]:
    count, labels, stats, centroids = cv2.connectedComponentsWithStats(mask, 8)
    components: list[_Component] = []
    for label in range(1, count):
        x, y, width, height, area = stats[label]
        if area <= 0:
            continue
        components.append(
            _Component(
                bbox=BoundingBox(int(x), int(y), int(width), int(height)),
                area=int(area),
                center_x=float(centroids[label][0]),
                center_y=float(centroids[label][1]),
            )
        )
    return components


def _expand_box(
    box: BoundingBox,
    image_width: int,
    image_height: int,
    scale_x: float,
    scale_y: float,
) -> BoundingBox:
    center_x = box.x + box.width / 2
    center_y = box.y + box.height / 2
    width = max(8, int(round(box.width * scale_x)))
    height = max(8, int(round(box.height * scale_y)))
    expanded = BoundingBox(
        x=int(round(center_x - width / 2)),
        y=int(round(center_y - height / 2)),
        width=width,
        height=height,
    )
    return _clamp_box(expanded, image_width, image_height)


def _build_part_masks(
    rgb: np.ndarray,
    eyes: tuple[_Component, _Component],
    nose: _Component,
    mouth: _Component,
) -> dict[str, np.ndarray]:
    return {
        "left_eye": _build_eye_mask(rgb, eyes[0]),
        "right_eye": _build_eye_mask(rgb, eyes[1]),
        "nose": _build_colored_part_mask(rgb, nose, scale_x=1.45, scale_y=1.45),
        "mouth": _build_colored_part_mask(rgb, mouth, scale_x=1.25, scale_y=1.45),
    }


def _refine_part_masks_with_sam(
    image: Image.Image,
    fallback_masks: dict[str, np.ndarray],
) -> dict[str, np.ndarray]:
    try:
        model, processor, device = _load_sam()
    except Exception:
        logger.warning("SAM model is not available. Falling back to OpenCV masks.", exc_info=True)
        return fallback_masks

    boxes: list[list[int]] = []
    names: list[str] = []
    for name in FACE_PART_NAMES:
        fallback_box = _bbox_from_mask(fallback_masks[name])
        prompt_box = _expand_box(
            fallback_box,
            image_width=image.width,
            image_height=image.height,
            scale_x=1.18,
            scale_y=1.18,
        )
        boxes.append(
            [
                prompt_box.x,
                prompt_box.y,
                prompt_box.x + prompt_box.width,
                prompt_box.y + prompt_box.height,
            ]
        )
        names.append(name)

    try:
        inputs = processor(image, input_boxes=[boxes], return_tensors="pt").to(device)
        import torch

        with torch.no_grad():
            outputs = model(**inputs)

        masks_tensor = processor.post_process_masks(
            outputs.pred_masks.detach().cpu(),
            inputs["original_sizes"].detach().cpu(),
            inputs["reshaped_input_sizes"].detach().cpu(),
        )[0]
        scores = outputs.iou_scores.detach().cpu().numpy()[0]
        masks = masks_tensor.numpy()
    except Exception:
        logger.warning("SAM mask refinement failed. Falling back to OpenCV masks.", exc_info=True)
        return fallback_masks

    refined_masks: dict[str, np.ndarray] = {}
    for index, name in enumerate(names):
        sam_mask = _select_sam_mask(masks[index], scores[index])
        sam_mask = _postprocess_sam_part_mask(
            sam_mask=sam_mask,
            fallback_mask=fallback_masks[name],
            image_width=image.width,
            image_height=image.height,
        )
        if sam_mask is None:
            refined_masks[name] = fallback_masks[name]
        else:
            refined_masks[name] = sam_mask

    return refined_masks


@lru_cache(maxsize=1)
def _load_grounding_dino():
    import torch
    from transformers import AutoModelForZeroShotObjectDetection, AutoProcessor

    if torch.cuda.is_available():
        device = "cuda"
    elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        device = "mps"
    else:
        device = "cpu"

    try:
        processor = AutoProcessor.from_pretrained(GROUNDING_DINO_MODEL_ID, local_files_only=True)
        model = AutoModelForZeroShotObjectDetection.from_pretrained(
            GROUNDING_DINO_MODEL_ID,
            local_files_only=True,
        ).to(device)
    except OSError:
        processor = AutoProcessor.from_pretrained(GROUNDING_DINO_MODEL_ID)
        model = AutoModelForZeroShotObjectDetection.from_pretrained(
            GROUNDING_DINO_MODEL_ID,
        ).to(device)
    model.eval()
    return model, processor, device


def _post_process_grounded_detection(
    processor: Any,
    outputs: Any,
    input_ids: Any,
    target_sizes: list[tuple[int, int]],
    box_threshold: float,
    text_threshold: float,
) -> dict[str, Any]:
    try:
        return processor.post_process_grounded_object_detection(
            outputs,
            input_ids,
            box_threshold=box_threshold,
            text_threshold=text_threshold,
            target_sizes=target_sizes,
        )[0]
    except TypeError:
        return processor.post_process_grounded_object_detection(
            outputs,
            input_ids,
            threshold=box_threshold,
            text_threshold=text_threshold,
            target_sizes=target_sizes,
        )[0]


@lru_cache(maxsize=1)
def _load_sam():
    import torch
    from transformers import SamModel, SamProcessor

    if torch.cuda.is_available():
        device = "cuda"
    elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        device = "mps"
    else:
        device = "cpu"

    try:
        processor = SamProcessor.from_pretrained(SAM_MODEL_ID, local_files_only=True)
        model = SamModel.from_pretrained(SAM_MODEL_ID, local_files_only=True).to(device)
    except OSError:
        processor = SamProcessor.from_pretrained(SAM_MODEL_ID)
        model = SamModel.from_pretrained(SAM_MODEL_ID).to(device)
    model.eval()
    return model, processor, device


def _select_sam_mask(candidate_masks: np.ndarray, candidate_scores: np.ndarray) -> np.ndarray:
    masks = np.asarray(candidate_masks)
    scores = np.asarray(candidate_scores).reshape(-1)
    if masks.ndim == 2:
        return masks > 0
    if masks.ndim == 3:
        mask_index = int(scores.argmax()) if len(scores) == masks.shape[0] else 0
        return masks[mask_index] > 0
    raise LLMException(message="SAM 마스크 응답 형식을 처리할 수 없습니다.")


def _postprocess_sam_part_mask(
    sam_mask: np.ndarray,
    fallback_mask: np.ndarray,
    image_width: int,
    image_height: int,
) -> np.ndarray | None:
    fallback_area = int((fallback_mask > 0).sum())
    if fallback_area == 0:
        return None

    fallback_box = _bbox_from_mask(fallback_mask)
    prompt_box = _expand_box(
        fallback_box,
        image_width=image_width,
        image_height=image_height,
        scale_x=1.28,
        scale_y=1.28,
    )
    prompt_region = np.zeros_like(fallback_mask, dtype=np.uint8)
    prompt_region[
        prompt_box.y : prompt_box.y + prompt_box.height,
        prompt_box.x : prompt_box.x + prompt_box.width,
    ] = 255

    clipped = (sam_mask.astype(np.uint8) * 255)
    clipped[prompt_region == 0] = 0
    if int((clipped > 0).sum()) == 0:
        return None

    overlap = int(((clipped > 0) & (fallback_mask > 0)).sum())
    sam_area = int((clipped > 0).sum())
    if overlap < max(8, int(fallback_area * 0.18)):
        return None
    if sam_area > fallback_area * 5.0 or sam_area < fallback_area * 0.2:
        return None

    clipped = cv2.morphologyEx(clipped, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    clipped = cv2.morphologyEx(clipped, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return clipped


def _build_eye_mask(rgb: np.ndarray, dark_component: _Component) -> np.ndarray:
    image_height, image_width = rgb.shape[:2]
    dark_box = dark_component.bbox
    search_box = _expand_box(
        dark_box,
        image_width=image_width,
        image_height=image_height,
        scale_x=3.2,
        scale_y=2.5,
    )
    crop = rgb[
        search_box.y : search_box.y + search_box.height,
        search_box.x : search_box.x + search_box.width,
    ]
    hsv = cv2.cvtColor(crop, cv2.COLOR_RGB2HSV)
    value = hsv[:, :, 2]
    saturation = hsv[:, :, 1]
    channel_range = crop.max(axis=2) - crop.min(axis=2)
    dark_like = (value < 125) & (saturation > 15)
    white_like = (value > 165) & (saturation < 90) & (channel_range < 90)
    feature_mask = ((dark_like | white_like).astype(np.uint8)) * 255
    feature_mask = cv2.morphologyEx(feature_mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))

    dark_center_x = dark_box.x + dark_box.width / 2
    dark_center_y = dark_box.y + dark_box.height / 2
    output_mask = np.zeros(rgb.shape[:2], dtype=np.uint8)

    for component in _connected_components(feature_mask):
        global_box = BoundingBox(
            x=search_box.x + component.bbox.x,
            y=search_box.y + component.bbox.y,
            width=component.bbox.width,
            height=component.bbox.height,
        )
        component_center_x = global_box.x + global_box.width / 2
        component_center_y = global_box.y + global_box.height / 2
        if component.area < 20:
            continue
        if global_box.width > dark_box.width * 3.0 or global_box.height > dark_box.height * 3.0:
            continue
        if abs(component_center_x - dark_center_x) > search_box.width * 0.32:
            continue
        if abs(component_center_y - dark_center_y) > search_box.height * 0.34:
            continue

        component_mask = feature_mask[
            component.bbox.y : component.bbox.y + component.bbox.height,
            component.bbox.x : component.bbox.x + component.bbox.width,
        ]
        output_mask[
            global_box.y : global_box.y + global_box.height,
            global_box.x : global_box.x + global_box.width,
        ][component_mask > 0] = 255

    output_mask[
        dark_box.y : dark_box.y + dark_box.height,
        dark_box.x : dark_box.x + dark_box.width,
    ] = np.maximum(
        output_mask[
            dark_box.y : dark_box.y + dark_box.height,
            dark_box.x : dark_box.x + dark_box.width,
        ],
        255,
    )
    output_mask = cv2.morphologyEx(output_mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    return cv2.dilate(output_mask, np.ones((3, 3), np.uint8), iterations=1)


def _build_colored_part_mask(
    rgb: np.ndarray,
    component: _Component,
    scale_x: float,
    scale_y: float,
) -> np.ndarray:
    image_height, image_width = rgb.shape[:2]
    search_box = _expand_box(
        component.bbox,
        image_width=image_width,
        image_height=image_height,
        scale_x=scale_x,
        scale_y=scale_y,
    )
    crop = rgb[
        search_box.y : search_box.y + search_box.height,
        search_box.x : search_box.x + search_box.width,
    ]
    hsv = cv2.cvtColor(crop, cv2.COLOR_RGB2HSV)
    hue = hsv[:, :, 0]
    saturation = hsv[:, :, 1]
    value = hsv[:, :, 2]

    local_component_box = BoundingBox(
        x=component.bbox.x - search_box.x,
        y=component.bbox.y - search_box.y,
        width=component.bbox.width,
        height=component.bbox.height,
    )
    component_hsv = hsv[
        local_component_box.y : local_component_box.y + local_component_box.height,
        local_component_box.x : local_component_box.x + local_component_box.width,
    ]
    component_saturation = component_hsv[:, :, 1]
    component_value = component_hsv[:, :, 2]
    component_hue = component_hsv[:, :, 0]
    component_red = (
        ((component_hue <= 35) | (component_hue >= 160) | ((component_hue >= 135) & (component_hue <= 178)))
        & (component_saturation > 45)
        & (component_value > 55)
    )
    component_dark = (component_value < 125) & (component_saturation > 15)
    component_blue = (
        (component_hue >= 85)
        & (component_hue <= 130)
        & (component_saturation > 70)
        & (component_value < 170)
    )

    red_or_pink = ((hue <= 35) | (hue >= 160) | ((hue >= 135) & (hue <= 178)))
    blue_line = (hue >= 85) & (hue <= 130)
    dark_line = (value < 125) & (saturation > 15)
    if int(component_red.sum()) >= 10:
        colored = red_or_pink & (saturation > 45) & (value > 55)
    elif int(component_dark.sum()) >= 10:
        colored = dark_line
    elif int(component_blue.sum()) >= 10:
        colored = blue_line & (saturation > 70) & (value < 170)
    else:
        colored = (saturation > 70) & (value < 170)

    local_mask = (colored.astype(np.uint8)) * 255
    local_mask = cv2.morphologyEx(local_mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))

    component_center_x = component.bbox.x + component.bbox.width / 2
    component_center_y = component.bbox.y + component.bbox.height / 2
    output_mask = np.zeros(rgb.shape[:2], dtype=np.uint8)

    for candidate in _connected_components(local_mask):
        global_box = BoundingBox(
            x=search_box.x + candidate.bbox.x,
            y=search_box.y + candidate.bbox.y,
            width=candidate.bbox.width,
            height=candidate.bbox.height,
        )
        candidate_center_x = global_box.x + global_box.width / 2
        candidate_center_y = global_box.y + global_box.height / 2
        if candidate.area < 8:
            continue
        if global_box.width > component.bbox.width * 2.6 or global_box.height > component.bbox.height * 2.6:
            continue
        if abs(candidate_center_x - component_center_x) > max(12, component.bbox.width * 0.9):
            continue
        if abs(candidate_center_y - component_center_y) > max(12, component.bbox.height * 0.9):
            continue

        candidate_mask = local_mask[
            candidate.bbox.y : candidate.bbox.y + candidate.bbox.height,
            candidate.bbox.x : candidate.bbox.x + candidate.bbox.width,
        ]
        output_mask[
            global_box.y : global_box.y + global_box.height,
            global_box.x : global_box.x + global_box.width,
        ][candidate_mask > 0] = 255

    if not np.any(output_mask):
        output_mask[
            component.bbox.y : component.bbox.y + component.bbox.height,
            component.bbox.x : component.bbox.x + component.bbox.width,
        ] = 255

    output_mask = cv2.morphologyEx(output_mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    return cv2.dilate(output_mask, np.ones((3, 3), np.uint8), iterations=1)


def _clamp_box(box: BoundingBox, image_width: int, image_height: int) -> BoundingBox:
    x = max(0, min(box.x, image_width - 1))
    y = max(0, min(box.y, image_height - 1))
    right = max(x + 1, min(box.x + box.width, image_width))
    bottom = max(y + 1, min(box.y + box.height, image_height))
    return BoundingBox(x=x, y=y, width=right - x, height=bottom - y)


def _to_position(
    center: tuple[float, float],
    box: BoundingBox,
    image_width: int,
    image_height: int,
) -> FacePartPosition:
    center_x = int(round(center[0]))
    center_y = int(round(center[1]))
    return FacePartPosition(
        x=center_x,
        y=center_y,
        x_percent=round(center_x / image_width * 100, 2),
        y_percent=round(center_y / image_height * 100, 2),
        bbox=box,
    )


def _position_to_json(position: FacePartPosition) -> dict:
    return {
        "x": position.x,
        "y": position.y,
        "xPercent": position.x_percent,
        "yPercent": position.y_percent,
        "bbox": asdict(position.bbox),
    }


def _bbox_from_mask(mask: np.ndarray) -> BoundingBox:
    ys, xs = np.where(mask > 0)
    if len(xs) == 0 or len(ys) == 0:
        raise LLMException(message="눈코입 파츠 마스크가 비어 있습니다.")

    x1 = int(xs.min())
    y1 = int(ys.min())
    x2 = int(xs.max()) + 1
    y2 = int(ys.max()) + 1
    return BoundingBox(x=x1, y=y1, width=x2 - x1, height=y2 - y1)


def _save_masked_part_crop(
    image: Image.Image,
    mask: np.ndarray,
    box: BoundingBox,
    output_path: Path,
) -> FacePartImage:
    crop = image.crop((box.x, box.y, box.x + box.width, box.y + box.height)).convert("RGBA")
    alpha = mask[box.y : box.y + box.height, box.x : box.x + box.width]
    crop_array = np.array(crop)
    crop_array[:, :, 3] = alpha
    crop_array[alpha == 0, :3] = 0
    crop = Image.fromarray(crop_array, mode="RGBA")
    crop.save(output_path)
    return _saved_image_from_path(output_path)


def _save_inpainted_image(
    rgb: np.ndarray,
    part_masks: dict[str, np.ndarray],
    output_dir: Path,
    output_path: Path,
    prefer_lama: bool = False,
) -> FacePartImage:
    mask = np.zeros(rgb.shape[:2], dtype=np.uint8)
    parts_mask = np.zeros(rgb.shape[:2], dtype=np.uint8)

    for name in FACE_PART_NAMES:
        parts_mask = cv2.bitwise_or(parts_mask, part_masks[name])
        expanded_part_mask = cv2.dilate(part_masks[name], np.ones((11, 11), np.uint8), iterations=1)
        mask = cv2.bitwise_or(mask, expanded_part_mask)

    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    mask = cv2.dilate(mask, np.ones((13, 13), np.uint8), iterations=1)
    Image.fromarray(mask).convert("L").save(output_dir / "inpaint_mask.png")
    Image.fromarray(parts_mask).convert("L").save(output_dir / "parts_mask.png")

    if prefer_lama:
        lama_output = _try_lama_inpaint(rgb, mask)
        if lama_output is not None:
            Image.fromarray(lama_output).save(output_path)
            return _saved_image_from_path(output_path)

    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    inpainted = cv2.inpaint(bgr, mask, 5, cv2.INPAINT_TELEA)
    output_rgb = cv2.cvtColor(inpainted, cv2.COLOR_BGR2RGB)
    Image.fromarray(output_rgb).save(output_path)
    return _saved_image_from_path(output_path)


def _try_lama_inpaint(rgb: np.ndarray, mask: np.ndarray) -> np.ndarray | None:
    try:
        lama = _load_lama()
        image = Image.fromarray(rgb).convert("RGB")
        mask_image = Image.fromarray(mask).convert("L")
        output = lama(image, mask_image)
        output_rgb = np.array(output.convert("RGB"))
        if output_rgb.shape[:2] != rgb.shape[:2]:
            return None
        return output_rgb
    except Exception:
        logger.warning("LaMa inpainting failed. Falling back to OpenCV Telea.", exc_info=True)
        return None


@lru_cache(maxsize=1)
def _load_lama():
    from simple_lama_inpainting import SimpleLama

    return SimpleLama()


def _save_animation_manifest(
    source_path: Path,
    image_width: int,
    image_height: int,
    boxes: dict[str, BoundingBox],
    positions: dict[str, FacePartPosition],
    inpainted_image: FacePartImage,
    output_path: Path,
) -> None:
    parts = []
    for name in FACE_PART_NAMES:
        box = boxes[name]
        position = positions[name]
        parts.append(
            {
                "id": name,
                "role": name,
                "label": name,
                "file": f"{name}.png",
                "bbox": asdict(box),
                "pivot": {"x": position.x, "y": position.y},
                "z_index": ROLE_Z_INDEX[name],
            }
        )

    face_left = min(box.x for box in boxes.values())
    face_top = min(box.y for box in boxes.values())
    face_right = max(box.x + box.width for box in boxes.values())
    face_bottom = max(box.y + box.height for box in boxes.values())

    def mk_emo(
        lx=0,
        ly=0,
        rx=0,
        ry=0,
        nx=0,
        ny=-20,
        mx=0,
        my=0,
        eye_scale=1.0,
        nose_scale=0.72,
        mouth_scale=1.0,
        r=0,
    ) -> dict:
        return {
            "left_eye": {"offset_x": lx, "offset_y": ly, "scale": eye_scale, "rotation": r},
            "right_eye": {"offset_x": rx or lx, "offset_y": ry or ly, "scale": eye_scale, "rotation": -r},
            "nose": {"offset_x": nx, "offset_y": ny, "scale": nose_scale, "rotation": 0},
            "mouth": {"offset_x": mx, "offset_y": my, "scale": mouth_scale, "rotation": 0},
        }

    manifest = {
        "canvas": {"width": image_width, "height": image_height},
        "source_image": source_path.name,
        "body": {"file": inpainted_image.file_name, "z_index": ROLE_Z_INDEX["body"]},
        "parts": parts,
        "face": {
            "anchor_box": {
                "x": face_left,
                "y": face_top,
                "width": face_right - face_left,
                "height": face_bottom - face_top,
            },
            "features": {
                name: {
                    "x": boxes[name].x,
                    "y": boxes[name].y,
                    "width": boxes[name].width,
                    "height": boxes[name].height,
                    "center_x": positions[name].x,
                    "center_y": positions[name].y,
                }
                for name in FACE_PART_NAMES
            },
            "expression_assets": {},
            "default_emotion": "original",
            "emotions": {
                "neutral": {"label": "neutral", **mk_emo(nose_scale=0.6, mouth_scale=0.8, my=-4)},
                "smile": {"label": "smile", **mk_emo(ly=-4, ry=-4, my=2, nose_scale=0.65, mouth_scale=0.8)},
                "sad": {"label": "sad", **mk_emo(ly=2, ry=2, my=4, eye_scale=1.4, nose_scale=0.6, mouth_scale=0.75, r=-5)},
                "angry": {"label": "angry", **mk_emo(ly=-10, ry=-10, my=2, eye_scale=1.5, nose_scale=0.65, mouth_scale=0.8, r=10)},
                "talk": {"label": "talk", **mk_emo(nose_scale=0.72, my=-4, mouth_scale=0.85)},
                "original": {"label": "original", **mk_emo(my=-8, nose_scale=0.72, mouth_scale=0.9)},
            },
            "editor_defaults": mk_emo(),
        },
        "animations": {
            "blink_interval_ms": 3200,
            "mouth_interval_ms": 900,
        },
    }
    output_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _saved_image_from_path(path: Path) -> FacePartImage:
    return FacePartImage(
        file_path=str(path),
        file_name=path.name,
        file_size_bytes=path.stat().st_size,
    )
