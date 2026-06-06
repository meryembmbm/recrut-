from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.database import create_tables
from app.routers import candidates, jobs, auth, reports
from app.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: créer les tables si elles n'existent pas
    create_tables()
    yield
    # Shutdown (optionnel: fermer connexions)


app = FastAPI(
    title="Plateforme de Recrutement Intelligente",
    description="API pour l'analyse de CVs, matching et génération de questions d'entretien",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — autoriser le frontend React
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Enregistrement des routers
app.include_router(auth.router,       prefix="/api/auth",       tags=["Authentification"])
app.include_router(candidates.router, prefix="/api/candidates", tags=["Candidats"])
app.include_router(jobs.router,       prefix="/api/jobs",       tags=["Offres d'emploi"])
app.include_router(reports.router,    prefix="/api/reports",    tags=["Rapports"])


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "Plateforme de recrutement — API v1.0"}


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "healthy"}
