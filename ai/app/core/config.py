from pathlib import Path
from pydantic_settings import BaseSettings


AI_ROOT = Path(__file__).resolve().parents[2]
PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    # API Keys: .env 파일의 GMS_KEY 값을 자동으로 읽어옵니다.
    gms_key: str = ""
    gms_base_url: str = "https://gms.ssafy.io/gmsapi/api.openai.com/v1"
    gms_model: str = "gpt-5-mini"
    qwen3_asr_model: str = "Qwen/Qwen3-ASR-1.7B"
    qwen3_asr_require_cuda: bool = False
    qwen3_asr_language: str = "Korean"
    qwen3_asr_context: str = "Korean child speech. Transcribe only the spoken Korean text."
    
    project_name: str = "Bbaekkom AI Server"

    class Config:
        env_file = (
            str(PROJECT_ROOT / ".env"),
            str(AI_ROOT / ".env"),
        )
        extra = "ignore"

settings = Settings()
