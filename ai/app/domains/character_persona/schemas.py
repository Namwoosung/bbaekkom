from pydantic import BaseModel, ConfigDict, Field


class CharacterPersonaPersonalityOption(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    personality_id: int = Field(alias="personalityId")
    personality_name: str = Field(alias="personalityName")


class CharacterPersonaGenerateRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    object_name: str = Field(alias="objectName")
    available_personalities: list[CharacterPersonaPersonalityOption] = Field(
        alias="availablePersonalities"
    )


class CharacterPersonaData(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    object_name: str = Field(alias="objectName")
    personality: CharacterPersonaPersonalityOption
    speaking_style: str = Field(alias="speakingStyle")
    voice_type: str = Field(alias="voiceType")


class CharacterPersonaGenerateResponse(BaseModel):
    status: int
    message: str
    data: CharacterPersonaData
