from pydantic import BaseModel, Field


class GeneratedCharacterImage(BaseModel):
    mime_type: str = Field(..., description="Generated image MIME type")
    saved: bool = Field(default=False, description="Whether the image was saved")
    file_path: str | None = Field(default=None, description="Saved image file path")
    file_name: str | None = Field(default=None, description="Saved image file name")
    file_size_bytes: int | None = Field(default=None, description="Saved image file size")
    base64_data: str = Field(
        ...,
        description="Generated image encoded as base64",
        exclude=True,
    )


class CharacterGenerationData(BaseModel):
    image: GeneratedCharacterImage
    prompt: str


class CharacterGenerationResponse(BaseModel):
    status: int
    message: str
    data: CharacterGenerationData
