from fastapi import APIRouter, File, Form, UploadFile

from app.domains.vision_generator.schemas import CharacterGenerationResponse
from app.domains.vision_generator.service import generate_character

router = APIRouter()


@router.post("/character", response_model=CharacterGenerationResponse)
async def generate_character_route(
    file: UploadFile | None = File(default=None),
    prompt: str | None = Form(default=None),
    provider: str = Form(default="gpt-image-1-mini"),
) -> CharacterGenerationResponse:
    return await generate_character(file=file, prompt=prompt, provider=provider)
