from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,       # vérifie la connexion avant usage
    pool_size=10,
    max_overflow=20,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Dépendance FastAPI — injecte une session DB dans chaque requête."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables():
    """Crée toutes les tables au démarrage (dev). En prod, utiliser Alembic."""
    from app.models import candidate, job, user  # noqa: F401 — import pour enregistrer les modèles
    Base.metadata.create_all(bind=engine)
