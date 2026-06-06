from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.job import Job
from app.schemas.job import JobCreate, JobOut, JobUpdate
from app.auth.dependencies import get_current_user

router = APIRouter()


@router.post("/", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = Job(**job_data.model_dump(), created_by=current_user.id)
    db.add(job)
    db.commit()
    db.refresh(job)
    job.candidates_count = 0
    return job


@router.get("/", response_model=List[JobOut])
def list_jobs(
    skip: int = 0,
    limit: int = 20,
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = db.query(Job).filter(Job.created_by == current_user.id)
    if active_only:
        query = query.filter(Job.is_active == True)
    jobs = query.offset(skip).limit(limit).all()
    for job in jobs:
        job.candidates_count = len(job.candidates)
    return jobs


# ── Routes publiques AVANT /{job_id} pour éviter le conflit ───────────────────
@router.get("/public", response_model=List[JobOut])
def list_public_jobs(
    db: Session = Depends(get_db),
):
    """Toutes les offres ouvertes — accessible aux candidats sans auth recruteur."""
    jobs = db.query(Job).filter(Job.is_active == True, Job.status == "ouvert").all()
    for job in jobs:
        job.candidates_count = 0
    return jobs


@router.get("/public/{job_id}", response_model=JobOut)
def get_public_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id, Job.is_active == True).first()
    if not job:
        raise HTTPException(status_code=404, detail="Offre non trouvée.")
    job.candidates_count = 0
    return job


# ── Routes recruteur (avec auth) ───────────────────────────────────────────────
@router.get("/{job_id}", response_model=JobOut)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id, Job.created_by == current_user.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Offre non trouvée.")
    job.candidates_count = len(job.candidates)
    return job


@router.patch("/{job_id}", response_model=JobOut)
def update_job(
    job_id: int,
    updates: JobUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id, Job.created_by == current_user.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Offre non trouvée.")
    for field, value in updates.model_dump(exclude_none=True).items():
        setattr(job, field, value)
    db.commit()
    db.refresh(job)
    return job


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job = db.query(Job).filter(Job.id == job_id, Job.created_by == current_user.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Offre non trouvée.")
    db.delete(job)
    db.commit()