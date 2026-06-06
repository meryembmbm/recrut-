from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    # Base
    APP_NAME: str = "Plateforme de Recrutement"
    DEBUG: bool = False
    # Base de données
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/recruitment_db"
    # JWT
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    # CORS
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]
    # Fichiers
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE_MB: int = 10
    # LLM (Ollama / Mistral)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    LLM_MODEL: str = "mistral"
    # Sentence-BERT
    SBERT_MODEL: str = "paraphrase-multilingual-MiniLM-L12-v2"

    # ── Gmail SMTP (pour les emails OTP) ─────────────────────────────────────
    # 1. Activez la validation en 2 étapes sur votre compte Gmail
    # 2. Allez sur : https://myaccount.google.com/apppasswords
    # 3. Créez un "Mot de passe d'application" → copiez les 16 caractères
    GMAIL_USER: str = "votre.email@gmail.com"         # ← votre adresse Gmail
    GMAIL_APP_PASSWORD: str = "xxxx xxxx xxxx xxxx"   # ← mot de passe d'application (16 car.)

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True

settings = Settings()