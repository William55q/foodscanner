from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/foodscan"
    REDIS_URL: str = "redis://localhost:6379/0"
    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: str = "password"
    OPENAI_API_KEY: Optional[str] = None
    JWT_SECRET_KEY: str = "your-secret-key-here"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    DASHSCOPE_API_KEY: Optional[str] = None
    QWEN_MODEL: Optional[str] = None
    QWEN_BASE_URL: Optional[str] = None
    
    class Config:
        env_file = ".env"

settings = Settings()
