from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import date
from enum import Enum

# --- Enums ---

class Gender(str, Enum):
    MALE = "MALE"
    FEMALE = "FEMALE"

class Emotion(str, Enum):
    ANGRY = "ANGRY"
    CRY = "CRY"
    BORING = "BORING"
    HAPPY = "HAPPY"
    LAUGHING = "LAUGHING"

class Category(str, Enum):
    COMMUNICATION = "COMMUNICATION"
    EDUCATION = "EDUCATION"

class SenderType(str, Enum):
    USER = "USER"
    SYSTEM = "SYSTEM"

class Animation(str, Enum):
    BOUNCE = "BOUNCE"
    WAVE = "WAVE"
    NOD = "NOD"
    SHAKE = "SHAKE"
    NONE = "NONE"

# --- Request Schemas ---

class SessionInfo(BaseModel):
    chat_session_id: int
    actual_duration_seconds: int
    requested_timer_minutes: int

class ProfileInfo(BaseModel):
    profile_id: int
    name: str
    birth_date: date
    gender: Gender
    development_level: int

class CharacterInfo(BaseModel):
    character_id: int
    character_name: str
    object_name: str
    personality: str
    speaking_style: str
    voice_type: str

class HiddenPrompt(BaseModel):
    hidden_prompt_id: int
    prompt: str

class UserInput(BaseModel):
    text: str

class ChatRequest(BaseModel):
    session: SessionInfo
    profile: ProfileInfo
    character: CharacterInfo
    hidden_prompt: List[HiddenPrompt] = Field(default_factory=list)
    past_sessions: List[dict] = Field(default_factory=list)
    past_messages: List[dict] = Field(default_factory=list)
    parent_reports: List[dict] = Field(default_factory=list)
    user_input: UserInput

# --- Response Schemas ---

class UsedHiddenPrompt(BaseModel):
    hidden_prompt_id: int
    applied: bool
    reason: str

class MemoryData(BaseModel):
    used_memories: List[dict] = Field(default_factory=list)
    used_hidden_prompts: List[UsedHiddenPrompt] = Field(default_factory=list)

class ResponseContent(BaseModel):
    text: str
    display_text: str
    tts_text: str
    emotion: Emotion
    animation: Animation

class Metrics(BaseModel):
    latency_ms: int
    prompt_tokens: int
    completion_tokens: int
    model: str

class ChatData(BaseModel):
    memory: MemoryData
    response: ResponseContent
    metrics: Metrics

class ChatResponse(BaseModel):
    success: bool
    message: str
    data: ChatData
