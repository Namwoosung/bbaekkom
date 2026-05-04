from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field


class SenderType(str, Enum):
    USER = "USER"
    SYSTEM = "SYSTEM"


class ChatSummaryCharacter(BaseModel):
    character_name: str = Field(alias="characterName")
    object_name: Optional[str] = Field(default=None, alias="objectName")
    personality: str
    speaking_style: Optional[str] = Field(default=None, alias="speakingStyle")


class ChatSummaryMessage(BaseModel):
    sender_type: SenderType = Field(alias="senderType")
    content: str
    is_interrupted: bool = Field(alias="isInterrupted")
    created_at: datetime = Field(alias="createdAt")


class ChatSummaryRequest(BaseModel):
    chat_session_id: str = Field(alias="chatSessionId")
    character: ChatSummaryCharacter
    messages: List[ChatSummaryMessage]


class ChatSummaryData(BaseModel):
    conversation_summary: str = Field(alias="conversationSummary")


class ChatSummaryResponse(BaseModel):
    status: int
    message: str
    data: ChatSummaryData
