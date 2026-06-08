from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "UniNeeds API"
    APP_ENV: str = "development"
    APP_DEBUG: bool = True

    BACKEND_CORS_ORIGINS: str = "http://localhost:5173"
    DATABASE_URL: str = "mysql+pymysql://root:@localhost:3306/unineeds"

    JWT_SECRET_KEY: str = "change-this-secret-key"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 5
    PRODUCT_IMAGE_MAX_SIZE_MB: int = 2
    PAYMENT_PROOF_MAX_SIZE_MB: int = 2

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.BACKEND_CORS_ORIGINS.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
