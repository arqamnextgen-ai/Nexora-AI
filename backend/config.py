from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    # --- Direct DATABASE_URL override (Supabase / Neon / Render / Cloud SQL)
    # Hosted providers give a single connection string. Set this to skip individual fields below.
    DATABASE_URL: Optional[str] = None

    # --- Individual DB fields (used only if DATABASE_URL is not set)
    POSTGRES_USER: str = "nexora_admin"
    POSTGRES_PASSWORD: str = "nexora_secure_pass_2026"
    POSTGRES_DB: str = "nexora_db"
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    
    SECRET_KEY: str = "nexora_super_jwt_secret_key_sih_2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-1.5-flash"
    
    OPENWEATHERMAP_API_KEY: Optional[str] = None
    OPENROUTESERVICE_API_KEY: Optional[str] = None
    
    ENVIRONMENT: str = "development"
    
    @property
    def RESOLVED_DATABASE_URL(self) -> str:
        if self.DATABASE_URL:
            # Supabase / Neon provide 'postgres://' scheme; SQLAlchemy requires 'postgresql://'
            url = self.DATABASE_URL
            if url.startswith("postgres://"):
                url = url.replace("postgres://", "postgresql://", 1)
            return url
        # Build from individual fields (local dev fallback)
        return f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
