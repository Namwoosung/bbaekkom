from pydantic import BaseModel, Field

from app.domains.llm_chat.schemas import (
    Animation,
    CharacterInfo,
    CurrentMessageInfo,
    Emotion,
    HiddenPrompt,
    MemoryData,
    ParentReportInfo,
    PastMessageInfo,
    PastSessionInfo,
    ProfileInfo,
    SessionInfo,
)


class ChatTalkContextRequest(BaseModel):
    session: SessionInfo
    profile: ProfileInfo
    character: CharacterInfo
    hidden_prompts: list[HiddenPrompt] = Field(default_factory=list)
    current_session_messages: list[CurrentMessageInfo] = Field(default_factory=list)
    past_sessions: list[PastSessionInfo] = Field(default_factory=list)
    past_messages: list[PastMessageInfo] = Field(default_factory=list)
    parent_reports: list[ParentReportInfo] = Field(default_factory=list)


class ChatTalkUserResponse(BaseModel):
    text: str


class ChatTalkTtsResponse(BaseModel):
    content_type: str
    encoding: str
    sample_rate_hertz: int
    base64: str


class ChatTalkAiResponse(BaseModel):
    text: str
    display_text: str
    tts_text: str
    emotion: Emotion
    animation: Animation
    tts: ChatTalkTtsResponse


class ChatTalkMetrics(BaseModel):
    latency_ms: int
    prompt_tokens: int
    completion_tokens: int
    tts_latency_ms: int
    model: str
    tts_model: str


class ChatTalkData(BaseModel):
    user: ChatTalkUserResponse
    memory: MemoryData
    response: ChatTalkAiResponse
    metrics: ChatTalkMetrics


class ChatTalkResponse(BaseModel):
    status: int
    message: str
    data: ChatTalkData
