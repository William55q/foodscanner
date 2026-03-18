from pydantic_settings import BaseSettings

class QwenSettings(BaseSettings):
    DASHSCOPE_API_KEY: str = "sk-6bb175a48821460eb6e6380c60b7eb5c"
    QWEN_MODEL: str = "qwen3.5-plus"
    QWEN_BASE_URL: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"

    class Config:
        extra = 'ignore'
        env_file = ".env"

qwen_settings = QwenSettings()
