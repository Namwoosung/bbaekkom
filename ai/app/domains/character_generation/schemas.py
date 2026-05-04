from pydantic import BaseModel, ConfigDict, Field

from app.domains.character_persona.schemas import (
    CharacterPersonaData,
    CharacterPersonaGenerateRequest,
)
from app.domains.vision_generator.schemas import CharacterImageResponse, FacePositionResponse


class CharacterGenerateRequest(CharacterPersonaGenerateRequest):
    pass


class CharacterGenerateData(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    character: CharacterPersonaData
    image: CharacterImageResponse
    face_position: FacePositionResponse = Field(serialization_alias="facePosition")


class CharacterGenerateResponse(BaseModel):
    status: int
    message: str
    data: CharacterGenerateData
