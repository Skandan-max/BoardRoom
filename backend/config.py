from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    GOOGLE_API_KEY: str
    MODEL_NAME: str = "gemini-3.1-flash-lite-preview"
    DATABASE_PATH: str = "boardroom.db"

    class Config:
        env_file = ".env"

settings = Settings()