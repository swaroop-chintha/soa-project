import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    LLM_PROVIDER: str = "openrouter"
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "~anthropic/claude-sonnet-latest"
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"

    AI_SERVICE_HOST: str = "0.0.0.0"
    AI_SERVICE_PORT: int = 8090

    AEGIS_API_BASE_URL: str = "http://localhost:8080"
    JWT_SECRET: str = "d41d8cd98f00b204e9800998ecf8427e_aegis_secure_jwt_secret_key_2026_spring_boot_3_3_4"

    DATABASE_URL: str = f"sqlite:///{BASE_DIR}/data/aegis_ai_chat.db"
    VECTOR_STORE_PATH: str = str(BASE_DIR / "data" / "chroma")
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"

    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:8080"

    model_config = SettingsConfigDict(
        env_file=[".env", "../.env"],
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

settings = Settings()
