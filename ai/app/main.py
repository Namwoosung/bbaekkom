from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from app.core.exceptions import BaseAppException
from app.core.handlers import (
    app_exception_handler,
    validation_exception_handler,
    general_exception_handler
)

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
import redis.asyncio as redis
from app.core.database import get_db
from app.core.redis_client import get_redis

from app.domains.llm_chat.router import router as llm_chat_router
from app.domains.chat_message.router import router as chat_message_router
from app.domains.chat_talk.router import router as chat_talk_router
from app.domains.chat_summary.router import router as chat_summary_router
from app.domains.vision_detector.router import router as vision_detector_router
from app.domains.vision_generator.router import router as vision_generator_router
from app.domains.character_generation.router import router as character_generation_router
from app.domains.character_persona.router import router as character_persona_router
from app.domains.stt.router import router as stt_router
from app.domains.tts.router import router as tts_router
from app.domains.report_service.router import router as report_service_router

app = FastAPI(
    title="Bbaekkom AI Server",
    version="0.1.0"
)

# 전역 예외 핸들러 등록
app.add_exception_handler(BaseAppException, app_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, general_exception_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 라우터 등록
app.include_router(llm_chat_router, prefix="/api/v1/chat", tags=["LLM Chat"])
app.include_router(chat_message_router, prefix="/api/v1/chats", tags=["Chat Message Pipeline"])
app.include_router(chat_talk_router, prefix="/api/v1/chats", tags=["Chat Talk Pipeline"])
app.include_router(chat_summary_router, prefix="/api/v1/chat", tags=["Chat Summary"])
app.include_router(vision_detector_router, prefix="/api/v1/vision/detect", tags=["Vision Detector"])
app.include_router(vision_generator_router, prefix="/api/v1/vision/generate", tags=["Vision Generator"])
app.include_router(character_generation_router, prefix="/api/v1/characters", tags=["Character Generation"])
app.include_router(character_persona_router, prefix="/api/v1/characters/persona", tags=["Character Persona"])
app.include_router(stt_router, prefix="/api/v1/stt", tags=["STT"])
app.include_router(tts_router, prefix="/api/v1/tts", tags=["TTS"])
app.include_router(report_service_router, prefix="/api/v1/report", tags=["Report Service"])

@app.get("/")
def health_check():
    return {"status": "ok", "message": "AI 서버가 정상적으로 실행 중입니다."}

@app.get("/db-test", tags=["Test"])
async def test_db_connections(
    db: AsyncSession = Depends(get_db),
    redis_client: redis.Redis = Depends(get_redis)
):
    results = {}
    
    # 1. PostgreSQL 연결 테스트
    try:
        result = await db.execute(text("SELECT 1"))
        if result.scalar() == 1:
            results["postgres"] = "🟢 Connected"
        else:
            results["postgres"] = "🔴 Unknown Error"
    except Exception as e:
        results["postgres"] = f"🔴 Failed: {str(e)}"

    # 2. Redis 연결 테스트
    try:
        ping_res = await redis_client.ping()
        if ping_res:
            results["redis"] = "🟢 Connected"
        else:
            results["redis"] = "🔴 Unknown Error"
    except Exception as e:
        results["redis"] = f"🔴 Failed: {str(e)}"
        
    return {"status": "test_complete", "connections": results}
