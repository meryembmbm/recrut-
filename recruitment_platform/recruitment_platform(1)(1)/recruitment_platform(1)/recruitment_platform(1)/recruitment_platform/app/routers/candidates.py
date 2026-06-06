from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status, BackgroundTasks, Form
from sqlalchemy.orm import Session
from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, ForeignKey
from sqlalchemy import func
from sqlalchemy.sql import func as sqlfunc
from typing import List, Optional
from datetime import datetime
import os

from app.database import get_db, Base
from app.models.candidate import Candidate
from app.models.job import Job
from app.schemas.candidate import CandidateCreate, CandidateOut, CandidateSummary, CandidateUpdate
from app.services.file_processor import FileProcessor
from app.services.nlp_extractor import NLPExtractor
from app.services.matcher import Matcher
from app.services.question_generator import QuestionGenerator
from app.auth.dependencies import get_current_user
from app.config import settings
from pydantic import BaseModel

router = APIRouter()
file_processor = FileProcessor()
nlp_extractor  = NLPExtractor()
matcher        = Matcher()
question_gen   = QuestionGenerator()


# ── Modèle Notification ───────────────────────────────────────────────────────
class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = {"extend_existing": True}

    id           = Column(Integer, primary_key=True, index=True)
    user_email   = Column(String(200), nullable=False, index=True)
    type         = Column(String(50), nullable=False)
    title        = Column(String(300), nullable=False)
    message      = Column(Text, nullable=False)
    is_read      = Column(Boolean, default=False)
    candidate_id = Column(Integer, nullable=True)
    job_id       = Column(Integer, nullable=True)
    created_at   = Column(DateTime(timezone=True), server_default=sqlfunc.now())


# ── Schémas ───────────────────────────────────────────────────────────────────
class InterviewSchedule(BaseModel):
    interview_date: str
    interview_time: str
    interview_type: str
    location: Optional[str] = None
    duration_minutes: int = 60
    notes: Optional[str] = None


class NotificationOut(BaseModel):
    id: int
    user_email: str
    type: str
    title: str
    message: str
    is_read: bool
    candidate_id: Optional[int]
    job_id: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True


def _get_recruiter_job_ids(db: Session, user_id: int) -> List[int]:
    jobs = db.query(Job.id).filter(Job.created_by == user_id).all()
    return [j.id for j in jobs]


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# ORDRE DES ROUTES — RÈGLE ABSOLUE :
# 1. Routes fixes sans paramètre  : /upload-cv, /my, /apply, /
# 2. Routes fixes avec paramètre  : /{id}/schedule-interview, /{id}/regenerate-questions
# 3. Routes dynamiques pures      : /{id}  (GET, PATCH, DELETE)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


# ── 1. Upload CV (recruteur) — MULTI-CV ───────────────────────────────────────
@router.post("/upload-cv", response_model=List[CandidateOut], status_code=status.HTTP_201_CREATED)
async def upload_cv(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    job_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job_id_int = int(job_id) if job_id and job_id.strip() else None

    if job_id_int:
        job = db.query(Job).filter(Job.id == job_id_int, Job.created_by == current_user.id).first()
        if not job:
            raise HTTPException(status_code=403, detail="Cette offre ne vous appartient pas.")

    allowed_types = ["application/pdf",
                     "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Seuls les fichiers PDF et DOCX sont acceptés.")

    try:
        saved_path = await file_processor.save_upload(file)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur sauvegarde fichier : {e}")

    try:
        cv_texts = file_processor.extract_cv_texts(saved_path)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Impossible de lire le CV : {e}")

    if not cv_texts:
        raise HTTPException(status_code=422, detail="Impossible d'extraire le texte du CV.")

    created_candidates = []
    for cv_text in cv_texts:
        if not cv_text.strip():
            continue
        extracted = nlp_extractor.extract(cv_text)
        email = extracted.get("email", f"unknown_{os.urandom(4).hex()}@temp.com")
        candidate = Candidate(
            name=extracted.get("name", "Inconnu"),
            email=email,
            phone=extracted.get("phone"),
            cv_filename=os.path.basename(saved_path),
            cv_raw_text=cv_text,
            skills=extracted.get("skills", []),
            experience=extracted.get("experience", []),
            education=extracted.get("education", []),
            languages=extracted.get("languages", []),
            job_id=job_id_int,
            status="processed",
            source="recruiter",
        )
        db.add(candidate)
        db.commit()
        db.refresh(candidate)
        background_tasks.add_task(_analyze_candidate, candidate.id, job_id_int)
        created_candidates.append(candidate)

    if not created_candidates:
        raise HTTPException(status_code=422, detail="Aucun CV valide détecté.")

    return created_candidates


# ── 2. Mes candidatures ────────────────────────────────────────────────────────
@router.get("/my", response_model=List[CandidateSummary])
def my_applications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return (
        db.query(Candidate)
        .filter(func.lower(Candidate.email) == func.lower(current_user.email))
        .order_by(Candidate.created_at.desc())
        .all()
    )


# ── 3. Notifications ──────────────────────────────────────────────────────────
@router.get("/my/notifications", response_model=List[NotificationOut])
def my_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return (
        db.query(Notification)
        .filter(func.lower(Notification.user_email) == func.lower(current_user.email))
        .order_by(Notification.created_at.desc())
        .all()
    )


# ── 4. Marquer notification comme lue ─────────────────────────────────────────
@router.patch("/my/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    notif = db.query(Notification).filter(
        Notification.id == notif_id,
        func.lower(Notification.user_email) == func.lower(current_user.email)
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification non trouvée.")
    notif.is_read = True
    db.commit()
    return {"message": "Notification marquée comme lue."}


# ── 5. Soumission CV candidat ─────────────────────────────────────────────────
@router.post("/apply", response_model=CandidateOut, status_code=status.HTTP_201_CREATED)
async def apply_as_candidate(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    job_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    job_id_int = int(job_id) if job_id and job_id.strip() else None

    allowed_types = ["application/pdf",
                     "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Seuls les fichiers PDF et DOCX sont acceptés.")

    try:
        saved_path = await file_processor.save_upload(file)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur sauvegarde : {e}")

    try:
        raw_text = file_processor.extract_text(saved_path)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Impossible de lire le CV : {e}")

    if not raw_text.strip():
        raise HTTPException(status_code=422, detail="Le CV semble vide ou illisible.")

    extracted = nlp_extractor.extract(raw_text)
    candidate_email = current_user.email

    if job_id_int:
        existing = db.query(Candidate).filter(
            func.lower(Candidate.email) == func.lower(candidate_email),
            Candidate.job_id == job_id_int
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Vous avez déjà postulé à cette offre.")

    candidate = Candidate(
        name=current_user.full_name or extracted.get("name", "Inconnu"),
        email=candidate_email,
        phone=extracted.get("phone"),
        cv_filename=os.path.basename(saved_path),
        cv_raw_text=raw_text,
        skills=extracted.get("skills", []),
        experience=extracted.get("experience", []),
        education=extracted.get("education", []),
        languages=extracted.get("languages", []),
        job_id=job_id_int,
        status="processed",
        source="candidate",
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    background_tasks.add_task(_analyze_candidate, candidate.id, job_id_int)
    return candidate


# ── 6. Liste candidats (recruteur) ────────────────────────────────────────────
@router.get("/", response_model=List[CandidateSummary])
def list_candidates(
    skip: int = 0,
    limit: int = 50,
    job_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    recruiter_job_ids = _get_recruiter_job_ids(db, current_user.id)
    query = db.query(Candidate).filter(Candidate.job_id.in_(recruiter_job_ids))
    if job_id:
        if job_id not in recruiter_job_ids:
            return []
        query = query.filter(Candidate.job_id == job_id)
    if status:
        query = query.filter(Candidate.status == status)
    return query.order_by(Candidate.global_score.desc().nullslast()).offset(skip).limit(limit).all()


# ── 7. Planifier entretien — AVANT /{candidate_id} ────────────────────────────
# ✅ CRITIQUE : doit être déclaré AVANT GET/PATCH/DELETE /{candidate_id}
@router.post("/{candidate_id}/schedule-interview", response_model=CandidateOut)
def schedule_interview(
    candidate_id: int,
    schedule: InterviewSchedule,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    recruiter_job_ids = _get_recruiter_job_ids(db, current_user.id)
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id,
        Candidate.job_id.in_(recruiter_job_ids)
    ).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidat non trouvé.")

    job = db.query(Job).filter(Job.id == candidate.job_id).first()
    job_title = job.title if job else "le poste"

    type_labels = {
        "presentiel": "En présentiel",
        "visio": "Visioconférence",
        "telephone": "Téléphonique"
    }
    type_label = type_labels.get(schedule.interview_type, schedule.interview_type)

    location_info = ""
    if schedule.location:
        if schedule.interview_type == "visio":
            location_info = f"\n🔗 Lien : {schedule.location}"
        elif schedule.interview_type == "presentiel":
            location_info = f"\n📍 Adresse : {schedule.location}"
        else:
            location_info = f"\n📞 Numéro : {schedule.location}"

    notes_info = f"\n📝 Notes : {schedule.notes}" if schedule.notes else ""

    message = (
        f"Votre entretien pour le poste \"{job_title}\" a été planifié !\n\n"
        f"📅 Date : {schedule.interview_date}\n"
        f"🕐 Heure : {schedule.interview_time}\n"
        f"⏱ Durée : {schedule.duration_minutes} minutes\n"
        f"📋 Type : {type_label}"
        f"{location_info}"
        f"{notes_info}"
    )

    notif = Notification(
        user_email=candidate.email,
        type="interview_scheduled",
        title=f"📅 Entretien planifié — {job_title}",
        message=message,
        candidate_id=candidate.id,
        job_id=candidate.job_id,
    )
    db.add(notif)

    if candidate.status not in ("shortlisted", "rejected"):
        candidate.status = "shortlisted"

    db.commit()
    db.refresh(candidate)

    # ✅ Envoi email réel au candidat (fonctionne avec ou sans compte)
    try:
        from app.services.email_service import send_interview_email
        company_name = job.company if job and hasattr(job, 'company') else ""
        send_interview_email(
            candidate_email  = candidate.email,
            candidate_name   = candidate.name,
            job_title        = job_title,
            company_name     = company_name or "",
            interview_date   = schedule.interview_date,
            interview_time   = schedule.interview_time,
            interview_type   = schedule.interview_type,
            duration_minutes = schedule.duration_minutes,
            location         = schedule.location,
            notes            = schedule.notes,
        )
    except Exception as e:
        print(f"[Email] Non bloquant : {e}")

    return candidate


# ── 8. Regénérer questions — AVANT /{candidate_id} ────────────────────────────
@router.post("/{candidate_id}/regenerate-questions", response_model=CandidateOut)
def regenerate_questions(
    candidate_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    recruiter_job_ids = _get_recruiter_job_ids(db, current_user.id)
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id,
        Candidate.job_id.in_(recruiter_job_ids)
    ).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidat non trouvé.")

    from app.models.candidate import InterviewQuestion
    db.query(InterviewQuestion).filter(InterviewQuestion.candidate_id == candidate_id).delete()

    try:
        questions = question_gen.generate(candidate)
        for i, q in enumerate(questions):
            db.add(InterviewQuestion(
                candidate_id=candidate.id,
                question=q["question"],
                category=q.get("category"),
                difficulty=q.get("difficulty"),
                order=i,
            ))
    except Exception as e:
        print(f"[QuestionGen] Erreur : {e}")

    db.commit()
    db.refresh(candidate)
    return candidate


# ── 9. Routes dynamiques pures /{candidate_id} — EN DERNIER ──────────────────

@router.get("/{candidate_id}", response_model=CandidateOut)
def get_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    recruiter_job_ids = _get_recruiter_job_ids(db, current_user.id)
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id,
        Candidate.job_id.in_(recruiter_job_ids)
    ).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidat non trouvé.")
    return candidate


@router.patch("/{candidate_id}", response_model=CandidateOut)
def update_candidate(
    candidate_id: int,
    updates: CandidateUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    recruiter_job_ids = _get_recruiter_job_ids(db, current_user.id)
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id,
        Candidate.job_id.in_(recruiter_job_ids)
    ).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidat non trouvé.")

    old_status = candidate.status
    for field, value in updates.model_dump(exclude_none=True).items():
        setattr(candidate, field, value)
    db.commit()
    db.refresh(candidate)

    if updates.status == "shortlisted" and old_status != "shortlisted":
        job = db.query(Job).filter(Job.id == candidate.job_id).first()
        job_title = job.title if job else "un poste"
        notif = Notification(
            user_email=candidate.email,
            type="shortlisted",
            title="🎉 Bonne nouvelle !",
            message=f"Félicitations {candidate.name} ! Vous avez été retenu(e) pour le poste \"{job_title}\". Le recruteur va vous contacter prochainement pour planifier un entretien.",
            candidate_id=candidate.id,
            job_id=candidate.job_id,
        )
        db.add(notif)
        db.commit()

    return candidate


@router.delete("/{candidate_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    recruiter_job_ids = _get_recruiter_job_ids(db, current_user.id)
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id,
        Candidate.job_id.in_(recruiter_job_ids)
    ).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidat non trouvé.")
    db.delete(candidate)
    db.commit()


# ── Tâche d'arrière-plan ──────────────────────────────────────────────────────
async def _analyze_candidate(candidate_id: int, job_id: Optional[int]):
    from app.database import SessionLocal
    db = SessionLocal()
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            return

        if job_id:
            job = db.query(Job).filter(Job.id == job_id).first()
            if job:
                try:
                    scores = matcher.compute_score(candidate, job)
                except Exception as e:
                    print(f"[Matcher] Fallback : {e}")
                    candidate_skills = set(s.lower() for s in (candidate.skills or []))
                    required_skills  = set(s.lower() for s in (job.required_skills or []))
                    tech = len(candidate_skills & required_skills) / len(required_skills) if required_skills else 0.5
                    edu  = 0.8 if candidate.education else 0.3
                    exp  = 0.7 if candidate.experience else 0.4
                    scores = {
                        "global":     round(tech * 0.5 + exp * 0.3 + edu * 0.2, 4),
                        "technical":  round(tech, 4),
                        "experience": round(exp, 4),
                        "education":  round(edu, 4),
                    }

                candidate.global_score = scores["global"]
                candidate.tech_score   = scores["technical"]
                candidate.exp_score    = scores["experience"]
                candidate.edu_score    = scores["education"]
                candidate.status       = "scored"

        try:
            questions = question_gen.generate(candidate)
            from app.models.candidate import InterviewQuestion
            for i, q in enumerate(questions):
                db.add(InterviewQuestion(
                    candidate_id=candidate.id,
                    question=q["question"],
                    category=q.get("category"),
                    difficulty=q.get("difficulty"),
                    order=i,
                ))
        except Exception as e:
            print(f"[QuestionGen] Erreur : {e}")

        db.commit()
    except Exception as e:
        print(f"[_analyze_candidate] Erreur : {e}")
    finally:
        db.close()