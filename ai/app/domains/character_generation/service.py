import asyncio

from fastapi import UploadFile

from app.core.exceptions import ValidationException
from app.domains.character_generation.schemas import (
    CharacterGenerateData,
    CharacterGenerateRequest,
    CharacterGenerateResponse,
)
from app.domains.character_persona.service import generate_character_persona_from_bytes
from app.domains.vision_generator.service import generate_character_image_data_from_bytes

ALLOWED_IMAGE_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024


async def generate_character(
    request: CharacterGenerateRequest,
    image: UploadFile | None,
) -> CharacterGenerateResponse:
    image_bytes, mime_type, file_name = await _read_required_image(image)

    persona_task = asyncio.create_task(
        generate_character_persona_from_bytes(
            request=request,
            image_bytes=image_bytes,
            mime_type=mime_type,
            file_name=file_name,
        )
    )
    image_task = asyncio.create_task(
        generate_character_image_data_from_bytes(
            image_bytes=image_bytes,
            mime_type=mime_type,
            file_name=file_name,
        )
    )

    try:
        character, generated_data = await asyncio.gather(persona_task, image_task)
    except Exception:
        for task in (persona_task, image_task):
            if not task.done():
                task.cancel()

        await asyncio.gather(persona_task, image_task, return_exceptions=True)
        raise

    return CharacterGenerateResponse(
        status=200,
        message="캐릭터 생성 성공",
        data=CharacterGenerateData(
            character=character,
            image=generated_data.image,
            face_position=generated_data.face_position,
        ),
    )


async def _read_required_image(file: UploadFile | None) -> tuple[bytes, str, str]:
    if not file:
        raise ValidationException(
            message="Image file is required to generate character.",
            data={"field": "image"},
        )

    try:
        content = await file.read()
    finally:
        await file.close()

    mime_type = file.content_type or ""
    if mime_type not in ALLOWED_IMAGE_CONTENT_TYPES:
        raise ValidationException(
            message="Unsupported image content type.",
            data={
                "contentType": mime_type,
                "supportedContentTypes": sorted(ALLOWED_IMAGE_CONTENT_TYPES),
            },
        )

    if not content:
        raise ValidationException(message="Uploaded image file is empty.")

    if len(content) > MAX_IMAGE_BYTES:
        raise ValidationException(
            message="Uploaded image file is too large.",
            data={"maxBytes": MAX_IMAGE_BYTES, "actualBytes": len(content)},
        )

    return content, mime_type, file.filename or "cutout-image.png"
