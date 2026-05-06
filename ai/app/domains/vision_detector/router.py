from fastapi import APIRouter, File, UploadFile

from app.domains.vision_detector.fastsam_service import extract_fastsam_object_candidates
from app.domains.vision_detector.rtdetr_service import extract_rtdetr_object_candidates
from app.domains.vision_detector.sam_service import extract_sam_object_candidates
from app.domains.vision_detector.schemas import ObjectCandidateExtractionResponse
from app.domains.vision_detector.service import extract_object_candidates
from app.domains.vision_detector.vlm_grounding_dino_service import (
    extract_object_grounding_dino_candidates,
    extract_vlm_grounding_dino_object_candidates,
)

router = APIRouter()


@router.post(
    "/object-candidates",
    response_model=ObjectCandidateExtractionResponse,
    response_model_exclude_none=True,
)
async def extract_object_candidates_route(
    file: UploadFile = File(...),
) -> ObjectCandidateExtractionResponse:
    return await extract_object_candidates(file=file)


@router.post(
    "/object-candidates/fastsam",
    response_model=ObjectCandidateExtractionResponse,
    response_model_exclude_none=True,
)
async def extract_fastsam_object_candidates_route(
    file: UploadFile = File(...),
) -> ObjectCandidateExtractionResponse:
    return await extract_fastsam_object_candidates(file=file)


@router.post(
    "/object-candidates/sam",
    response_model=ObjectCandidateExtractionResponse,
    response_model_exclude_none=True,
)
async def extract_sam_object_candidates_route(
    file: UploadFile = File(...),
) -> ObjectCandidateExtractionResponse:
    return await extract_sam_object_candidates(file=file)


@router.post(
    "/object-candidates/rtdetr",
    response_model=ObjectCandidateExtractionResponse,
    response_model_exclude_none=True,
)
async def extract_rtdetr_object_candidates_route(
    file: UploadFile = File(...),
) -> ObjectCandidateExtractionResponse:
    return await extract_rtdetr_object_candidates(file=file)


@router.post(
    "/object-candidates/vlm-grounding-dino",
    response_model=ObjectCandidateExtractionResponse,
    response_model_exclude_none=True,
)
async def extract_vlm_grounding_dino_object_candidates_route(
    file: UploadFile = File(...),
) -> ObjectCandidateExtractionResponse:
    return await extract_vlm_grounding_dino_object_candidates(file=file)


@router.post(
    "/object-candidates/grounding-dino-object",
    response_model=ObjectCandidateExtractionResponse,
    response_model_exclude_none=True,
)
async def extract_object_grounding_dino_candidates_route(
    file: UploadFile = File(...),
) -> ObjectCandidateExtractionResponse:
    return await extract_object_grounding_dino_candidates(file=file)
