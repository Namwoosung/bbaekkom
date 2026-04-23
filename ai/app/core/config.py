from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # API Keys: .env 파일의 GMS_KEY 값을 자동으로 읽어옵니다.
    gms_key: str = ""
    
    project_name: str = "Bbaekkom AI Server"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()