from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    message: str = Field(..., description="사용자의 입력 텍스트", example="안녕, 넌 누구니?")

class ChatResponse(BaseModel):
    reply: str = Field(..., description="AI가 생성한 답변 텍스트")
