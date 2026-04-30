from pydantic import BaseModel, Field


class FacePartBoundingBox(BaseModel):
    x: int
    y: int
    width: int
    height: int


class FacePartPosition(BaseModel):
    x: int
    y: int
    x_percent: float = Field(..., serialization_alias="xPercent")
    y_percent: float = Field(..., serialization_alias="yPercent")
    bbox: FacePartBoundingBox


class FacePartImage(BaseModel):
    file_path: str
    file_name: str
    file_size_bytes: int


class GeneratedFaceAssets(BaseModel):
    face_position: dict[str, FacePartPosition]
    face_parts: dict[str, FacePartImage]
    inpainted_image: FacePartImage
    metadata_path: str
    animation_manifest_path: str


class GeneratedCharacterImage(BaseModel):
    mime_type: str = Field(..., description="Generated image MIME type")
    saved: bool = Field(default=False, description="Whether the image was saved")
    file_path: str | None = Field(default=None, description="Saved image file path")
    file_name: str | None = Field(default=None, description="Saved image file name")
    file_size_bytes: int | None = Field(default=None, description="Saved image file size")
    face_position: dict[str, FacePartPosition] | None = Field(
        default=None,
        description="Detected face part positions in pixels and percentages",
    )
    face_parts: dict[str, FacePartImage] | None = Field(
        default=None,
        description="Separated eye, nose, and mouth image files",
    )
    inpainted_image: FacePartImage | None = Field(
        default=None,
        description="Generated image with face parts inpainted out",
    )
    face_metadata_path: str | None = Field(
        default=None,
        description="Metadata JSON path for extracted face assets",
    )
    animation_manifest_path: str | None = Field(
        default=None,
        description="Animation manifest JSON path for extracted face assets",
    )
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
