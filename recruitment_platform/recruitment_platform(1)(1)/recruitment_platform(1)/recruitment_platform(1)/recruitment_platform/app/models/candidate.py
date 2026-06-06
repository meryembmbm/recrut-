from sqlalchemy import Column, Integer, String, Float, Text, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Candidate(Base):
    __tablename__ = "candidates"

    id            = Column(Integer, primary_key=True, index=True)
    name          = Column(String(200), nullable=False)
    # BUG CORRIGÉ #2 : unique=True supprimé → un candidat peut postuler à plusieurs offres
    # L'unicité est gérée logiquement dans le router (email + job_id uniques ensemble)
    email         = Column(String(200), index=True, nullable=False)
    phone         = Column(String(50), nullable=True)

    # Fichier CV
    cv_filename   = Column(String(300), nullable=True)
    cv_raw_text   = Column(Text, nullable=True)

    # Extraction NLP (stocké en JSON)
    skills        = Column(JSON, default=list)
    experience    = Column(JSON, default=list)
    education     = Column(JSON, default=list)
    languages     = Column(JSON, default=list)

    # Scores
    global_score  = Column(Float, nullable=True)
    tech_score    = Column(Float, nullable=True)
    exp_score     = Column(Float, nullable=True)
    edu_score     = Column(Float, nullable=True)

    # Source
    source        = Column(String(50), default="recruiter")

    # Statut dans le pipeline
    status        = Column(String(50), default="uploaded")

    # Timestamps
    created_at    = Column(DateTime(timezone=True), server_default=func.now())
    updated_at    = Column(DateTime(timezone=True), onupdate=func.now())

    # Relations
    job_id        = Column(Integer, ForeignKey("jobs.id"), nullable=True)
    job           = relationship("Job", back_populates="candidates")
    questions     = relationship("InterviewQuestion", back_populates="candidate", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Candidate(id={self.id}, name={self.name}, score={self.global_score})>"


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id           = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=False)
    question     = Column(Text, nullable=False)
    category     = Column(String(100), nullable=True)
    difficulty   = Column(String(50), nullable=True)
    order        = Column(Integer, default=0)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

    candidate    = relationship("Candidate", back_populates="questions")