from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# [팀원 안내] 
# 본인이 담당한 도메인의 router.py 구축이 완료되면,
# 아래에서 본인 기능에 해당하는 import 줄의 주석을 해제하세요.

# from app.domains.vision_detector.router import router as vision_detector_router
# from app.domains.vision_generator.router import router as vision_generator_router
# from app.domains.stt.router import router as stt_router
# from app.domains.llm_chat.router import router as llm_chat_router
# from app.domains.tts.router import router as tts_router
# from app.domains.report_service.router import router as report_service_router

app = FastAPI(
    title="Bbaekkom AI Server",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# [팀원 안내]
# import 주석을 해제했다면, 아래 라우터 등록 코드의 주석도 해제하여 서버에 연결하세요.

# app.include_router(vision_detector_router, prefix="/api/v1/vision/detect", tags=["Vision Detector"])
# app.include_router(vision_generator_router, prefix="/api/v1/vision/generate", tags=["Vision Generator"])
# app.include_router(stt_router, prefix="/api/v1/stt", tags=["STT"])
# app.include_router(llm_chat_router, prefix="/api/v1/chat", tags=["LLM Chat"])
# app.include_router(tts_router, prefix="/api/v1/tts", tags=["TTS"])
# app.include_router(report_service_router, prefix="/api/v1/report", tags=["Report Service"])

@app.get("/")
def health_check():
    return {"status": "ok", "message": "AI 서버가 정상적으로 실행 중입니다."}