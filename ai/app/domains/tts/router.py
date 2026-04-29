from fastapi import APIRouter

from app.domains.tts.schemas import TtsSynthesizeRequest, TtsSynthesizeResponse
from app.domains.tts.service import synthesize_speech

router = APIRouter()


@router.post("/synthesize", response_model=TtsSynthesizeResponse)
async def synthesize(request: TtsSynthesizeRequest) -> TtsSynthesizeResponse:
    """
    Gemini TTS 테스트 및 파이프라인 연동용 음성 합성 API입니다.
    """
    return await synthesize_speech(request)
