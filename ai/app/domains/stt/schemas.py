from pydantic import BaseModel


class SttData(BaseModel):
    """STT 변환 결과 데이터입니다."""

    text: str


class TtsData(BaseModel):
    """TTS 변환 결과 데이터입니다."""

    text: str


class ConversationResponse(BaseModel):
    """사용자 발화와 AI 응답을 함께 담는 대화 응답 데이터입니다."""

    user: SttData
    ai: TtsData


class SttResponse(BaseModel):
    """Spring 백엔드 연동 규격에 맞춘 STT 성공 응답입니다."""

    status: int
    message: str
    data: ConversationResponse
