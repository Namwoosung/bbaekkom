from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # API Keys: .env 파일의 GMS_KEY 값을 자동으로 읽어옵니다.
    gms_key: str = ""
    gms_base_url: str = "https://gms.ssafy.io/gmsapi/api.openai.com/v1"
    gms_model: str = "gpt-5-mini"
    
    project_name: str = "Bbaekkom AI Server"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()