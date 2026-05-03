import json

from fastapi import APIRouter, File, Form, UploadFile
from pydantic import ValidationError

from app.core.exceptions import ValidationException
from app.domains.character_generation.schemas import (
    CharacterGenerateRequest,
    CharacterGenerateResponse,
)
from app.domains.character_generation.service import generate_character

router = APIRouter()


@router.post(
    "/generate",
    response_model=CharacterGenerateResponse,
    response_model_by_alias=True,
)
async def generate(
    image: UploadFile = File(...),
    request: str = Form(...),
) -> CharacterGenerateResponse:
    try:
        parsed_request = CharacterGenerateRequest.model_validate_json(request)
    except (ValidationError, ValueError, json.JSONDecodeError) as exc:
        raise ValidationException(
            message="Invalid character generation request.",
            data={"detail": str(exc)},
        ) from exc

    return await generate_character(parsed_request, image)
