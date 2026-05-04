from fastapi import APIRouter, File, UploadFile

from app.domains.vision_generator.schemas import CharacterGenerationResponse
from app.domains.vision_generator.service import generate_character

router = APIRouter()


@router.post("/character", response_model=CharacterGenerationResponse)
async def generate_character_route(
    file: UploadFile | None = File(default=None),
) -> CharacterGenerationResponse:
    return await generate_character(file=file)
