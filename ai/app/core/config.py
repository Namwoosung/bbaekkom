from pathlib import Path

from pydantic_settings import BaseSettings


AI_ROOT = Path(__file__).resolve().parents[2]
PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    # API Keys: .env 파일의 GMS_KEY 값을 자동으로 읽어옵니다.
    gms_key: str = ""
    gms_base_url: str = "https://gms.ssafy.io/gmsapi/api.openai.com/v1"
    gms_model: str = "gpt-5-mini"
    gms_gemini_base_url: str = "https://gms.ssafy.io/gmsapi/generativelanguage.googleapis.com/v1beta/models"
    qwen3_asr_model: str = "Qwen/Qwen3-ASR-1.7B"
    qwen3_asr_require_cuda: bool = False
    qwen3_asr_language: str = "Korean"
    qwen3_asr_context: str = (
        "한국어 아이 음성입니다. "
        "들리는 소리를 자연스러운 한국어 문장으로 정확히 받아쓰세요."
        "비슷하게 들리더라도 문맥상 자연스러운 한국어 표현을 우선하세요. "
    )
    
    project_name: str = "Bbaekkom AI Server"

    class Config:
        env_file = (
            str(PROJECT_ROOT / ".env"),
            str(AI_ROOT / ".env"),
        )
        extra = "ignore"

settings = Settings()
