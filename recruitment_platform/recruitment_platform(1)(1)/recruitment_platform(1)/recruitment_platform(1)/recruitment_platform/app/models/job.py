from sqlalchemy import Column, Integer, String, Text, JSON, DateTime, Boolean, Float, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Job(Base):
    __tablename__ = "jobs"

    id                   = Column(Integer, primary_key=True, index=True)
    title                = Column(String(300), nullable=False)
    company              = Column(String(200), nullable=True)
    description          = Column(Text, nullable=False)
    department           = Column(String(100), nullable=True)
    contract             = Column(String(50), nullable=True)   # CDI, CDD, Stage...
    location             = Column(String(200), nullable=True)
    status               = Column(String(50), default="ouvert")  # ouvert, en_cours, fermé
    deadline             = Column(String(20), nullable=True)   # date ISO string
    salary_min           = Column(Float, nullable=True)
    salary_max           = Column(Float, nullable=True)
    experience_level     = Column(String(50), nullable=True)   # Junior, Senior...

    # Compétences et exigences
    required_skills      = Column(JSON, default=list)
    preferred_skills     = Column(JSON, default=list)
    min_experience_years = Column(Integer, default=0)
    education_level      = Column(String(100), nullable=True)

    # Embedding Sentence-BERT (JSON pour PostgreSQL)
    description_embedding = Column(JSON, nullable=True)

    is_active            = Column(Boolean, default=True)
    created_at           = Column(DateTime(timezone=True), server_default=func.now())
    updated_at           = Column(DateTime(timezone=True), onupdate=func.now())

    # Recruteur propriétaire de l'offre
    created_by           = Column(Integer, ForeignKey("users.id"), nullable=True)
    recruiter            = relationship("User", foreign_keys=[created_by])

    # Relations
    candidates           = relationship("Candidate", back_populates="job")

    def __repr__(self):
        return f"<Job(id={self.id}, title={self.title})>"