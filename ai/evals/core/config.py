from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class _DbSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env",
        extra="ignore",
    )
    mysql_host: str
    mysql_port: int
    mysql_username: str
    mysql_root_password: str
    mysql_database: str


db_settings = _DbSettings()
