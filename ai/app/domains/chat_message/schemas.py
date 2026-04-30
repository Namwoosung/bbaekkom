from pydantic import BaseModel, ConfigDict, Field

from app.domains.llm_chat.schemas import Animation, Emotion, MemoryData


class ChatMessageUserResponse(BaseModel):
    text: str


class ChatMessageTtsResponse(BaseModel):
    content_type: str
    encoding: str
    sample_rate_hertz: int
    base64: str


class ChatMessageAiResponse(BaseModel):
    text: str
    display_text: str
    tts_text: str
    emotion: Emotion
    animation: Animation
    tts: ChatMessageTtsResponse


class ChatMessagePipelineMetrics(BaseModel):
    latency_ms: int
    stt_latency_ms: int
    tts_latency_ms: int
    prompt_tokens: int = 0
    completion_tokens: int = 0
    model: str = "temporary-chat-message-response"
    tts_model: str


class ChatMessagePipelineData(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    chat_session_id: int
    is_interrupted: bool = Field(alias="isInterrupted")
    user: ChatMessageUserResponse
    memory: MemoryData
    response: ChatMessageAiResponse
    metrics: ChatMessagePipelineMetrics


class ChatMessagePipelineResponse(BaseModel):
    status: int
    message: str
    data: ChatMessagePipelineData
