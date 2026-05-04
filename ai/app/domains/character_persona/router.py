import json

from fastapi import APIRouter, File, Form, UploadFile
from pydantic import ValidationError

from app.core.exceptions import ValidationException

from app.domains.character_persona.schemas import (
    CharacterPersonaGenerateRequest,
    CharacterPersonaGenerateResponse,
)
from app.domains.character_persona.service import generate_character_persona

router = APIRouter()


@router.post(
    "/generate",
    response_model=CharacterPersonaGenerateResponse,
    response_model_by_alias=True,
)
async def generate(
    image: UploadFile = File(...),
    request: str = Form(...),
) -> CharacterPersonaGenerateResponse:
    try:
        parsed_request = CharacterPersonaGenerateRequest.model_validate_json(request)
    except (ValidationError, ValueError, json.JSONDecodeError) as exc:
        raise ValidationException(
            message="Invalid character persona generation request.",
            data={"detail": str(exc)},
        ) from exc

    return await generate_character_persona(parsed_request, image)
