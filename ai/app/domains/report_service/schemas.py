from datetime import date, datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel

# -- Request Schema --

class Category(str, Enum):
    COMMUNICATION = "COMMUNICATION"
    EDUCATION = "EDUCATION"


class CharacterInfo(BaseModel):
    character_id: int
    personality_id: int
    hidden_prompt: Optional[str] = None


class Message(BaseModel):
    chat_message_id: int
    sender_type: str
    content: str


class ChatSession(BaseModel):
    chat_session_id: int
    start_at: datetime
    end_at: Optional[datetime] = None
    character_info: CharacterInfo
    messages: List[Message] = []


class ReportRequest(BaseModel):
    profile_id: int
    name: str
    birth_date: date
    gender: str
    development_level: int
    chat_history: List[ChatSession] = []

# -- Response Schema --

class GuideStep(BaseModel):
    step: int
    title: str
    timing: str
    description: str


class GuideContent(BaseModel):
    observation: str
    guides: List[GuideStep]


class ParentingGuide(BaseModel):
    category: Category
    content: GuideContent


class ParentingRecommendation(BaseModel):
    parenting_guides: List[ParentingGuide] = []
    parenting_recommendation_summary: str


class ReportMetrics(BaseModel): # 평가용(최종 때 필삭)
    latency_ms: int
    prompt_tokens: int
    completion_tokens: int
    model: str


class ReportResponse(BaseModel):
    profile_id: int
    parenting_recommendation: ParentingRecommendation
    metrics: ReportMetrics