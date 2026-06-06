from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.job import Job
from app.models.candidate import Candidate
from app.services.report_generator import ReportGenerator
from app.auth.dependencies import get_current_user

router = APIRouter()
report_gen = ReportGenerator()


def _get_recruiter_job_ids(db: Session, user_id: int) -> List[int]:
    jobs = db.query(Job.id).filter(Job.created_by == user_id).all()
    return [j.id for j in jobs]


@router.get("/job/{job_id}/pdf")
def generate_job_report(
    job_id: int,
    top_n: int = 5,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Génère un rapport PDF pour les top N candidats d'une offre (du recruteur)."""
    job = db.query(Job).filter(Job.id == job_id, Job.created_by == current_user.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Offre non trouvée.")

    candidates = (
        db.query(Candidate)
        .filter(Candidate.job_id == job_id)
        .order_by(Candidate.global_score.desc().nullslast())
        .limit(top_n)
        .all()
    )

    if not candidates:
        raise HTTPException(status_code=404, detail="Aucun candidat pour cette offre.")

    pdf_path = report_gen.generate_pdf(job=job, candidates=candidates)

    return FileResponse(
        path=pdf_path,
        media_type="application/pdf",
        filename=f"rapport_{job.title.replace(' ', '_')}.pdf",
    )


@router.get("/dashboard")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Statistiques du tableau de bord — uniquement pour les offres du recruteur connecté."""
    recruiter_job_ids = _get_recruiter_job_ids(db, current_user.id)

    # Offres actives du recruteur
    total_jobs = db.query(Job).filter(
        Job.created_by == current_user.id,
        Job.is_active == True
    ).count()

    # Candidats liés aux offres du recruteur
    candidates_query = db.query(Candidate).filter(
        Candidate.job_id.in_(recruiter_job_ids)
    )

    total_candidates = candidates_query.count()
    shortlisted      = candidates_query.filter(Candidate.status == "shortlisted").count()
    scored           = candidates_query.filter(Candidate.global_score.isnot(None)).count()

    # Distribution des scores
    score_buckets = {"0-25": 0, "25-50": 0, "50-75": 0, "75-100": 0}
    for c in candidates_query.filter(Candidate.global_score.isnot(None)).all():
        s = c.global_score * 100
        if s < 25:   score_buckets["0-25"]   += 1
        elif s < 50: score_buckets["25-50"]  += 1
        elif s < 75: score_buckets["50-75"]  += 1
        else:        score_buckets["75-100"] += 1

    return {
        "total_candidates": total_candidates,
        "shortlisted":      shortlisted,
        "scored":           scored,
        "active_jobs":      total_jobs,
        "score_distribution": score_buckets,
    }