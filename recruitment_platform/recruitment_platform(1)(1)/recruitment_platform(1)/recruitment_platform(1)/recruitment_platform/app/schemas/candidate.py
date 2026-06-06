from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


class ExperienceItem(BaseModel):
    title: str
    company: Optional[str] = None
    years: Optional[float] = None
    description: Optional[str] = None


class EducationItem(BaseModel):
    degree: str
    field: Optional[str] = None
    institution: Optional[str] = None
    year: Optional[int] = None


class InterviewQuestionOut(BaseModel):
    id: int
    question: str
    category: Optional[str]
    difficulty: Optional[str]
    order: int

    class Config:
        from_attributes = True


# ── Création manuelle ──────────────────────────────────────────────────────────
class CandidateCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    job_id: Optional[int] = None


# ── Mise à jour ────────────────────────────────────────────────────────────────
class CandidateUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[str] = None
    job_id: Optional[int] = None


# ── Réponse complète ───────────────────────────────────────────────────────────
class CandidateOut(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str]
    cv_filename: Optional[str]
    skills: List[str]
    experience: List[dict]
    education: List[dict]
    languages: List[str]
    global_score: Optional[float]
    tech_score: Optional[float]
    exp_score: Optional[float]
    edu_score: Optional[float]
    status: str
    job_id: Optional[int]
    created_at: datetime
    questions: List[InterviewQuestionOut] = []

    class Config:
        from_attributes = True


# ── Résumé liste ───────────────────────────────────────────────────────────────
class CandidateSummary(BaseModel):
    id: int
    name: str
    email: str
    global_score: Optional[float]
    status: str
    skills: List[str]
    job_id: Optional[int]
    source: Optional[str] = "recruiter"
    created_at: datetime

    class Config:
        from_attributes = True