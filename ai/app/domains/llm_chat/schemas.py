from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import date, datetime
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

class PersonalityInfo(BaseModel):
    personality_id: int
    personality_name: str

class SessionInfo(BaseModel):
    chat_session_id: int
    actual_duration_seconds: int
    requested_timer_minutes: int
    started_at: datetime
    ended_at: Optional[datetime] = None
    is_active: bool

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
    personality: PersonalityInfo
    speaking_style: str
    voice_type: str
    last_chat_at: Optional[datetime] = None
    last_timer_minutes: Optional[int] = None

class HiddenPrompt(BaseModel):
    hidden_prompt_id: int
    prompt: str

class UserInput(BaseModel):
    text: str
    created_at: datetime

class PastSessionInfo(BaseModel):
    chat_session_id: int
    character_id: int
    requested_timer_minutes: int
    actual_duration_seconds: int
    started_at: datetime
    ended_at: Optional[datetime] = None
    conversation_summary: str

class PastMessageInfo(BaseModel):
    chat_message_id: int
    chat_session_id: int
    sender_type: SenderType
    content: str
    created_at: datetime
    similarity_score: float

class ReportKeyword(BaseModel):
    report_keyword_id: int
    keyword: str
    frequency: int

class ReportGuide(BaseModel):
    report_guide_id: int
    category: Category
    content: str

class ParentReportInfo(BaseModel):
    report_id: int
    report_year: int
    report_week: int
    period_start_date: date
    period_end_date: date
    total_chat_sessions: int
    total_chat_duration_seconds: int
    days_after_birth: int
    development_level_snapshot: int
    development_summary: str
    parenting_recommendation_summary: str
    keywords: List[ReportKeyword] = Field(default_factory=list)
    guides: List[ReportGuide] = Field(default_factory=list)

class CurrentMessageInfo(BaseModel):
    chat_message_id: int
    sender_type: SenderType
    content: str
    response_latency_ms: Optional[int] = None
    is_interrupted: bool
    created_at: datetime

class ChatRequest(BaseModel):
    session: SessionInfo
    profile: ProfileInfo
    character: CharacterInfo
    hidden_prompts: List[HiddenPrompt] = Field(default_factory=list)
    current_session_messages: List[CurrentMessageInfo] = Field(default_factory=list)
    past_sessions: List[PastSessionInfo] = Field(default_factory=list)
    past_messages: List[PastMessageInfo] = Field(default_factory=list)
    parent_reports: List[ParentReportInfo] = Field(default_factory=list)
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
