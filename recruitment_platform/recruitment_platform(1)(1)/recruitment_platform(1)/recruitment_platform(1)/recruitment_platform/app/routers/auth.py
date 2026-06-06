from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional

from app.database import get_db
from app.models.user import User
from app.auth.jwt_handler import (
    create_access_token,
    create_refresh_token,
    verify_token,
    hash_password,
    verify_password,
)
from app.auth.dependencies import get_current_user
from app.services.otp_service import generate_otp, store_otp, verify_otp, send_otp_email

router = APIRouter()

ALLOWED_ROLES = {"recruiter", "candidate"}


# ── Schémas ───────────────────────────────────────────────────────────────────

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    role: Optional[str] = "recruiter"

class RefreshRequest(BaseModel):
    refresh_token: str

class UserOut(BaseModel):
    id: int
    email: str
    full_name: Optional[str]
    role: str
    is_active: bool
    class Config:
        from_attributes = True

# ── Nouveaux schémas OTP ──────────────────────────────────────────────────────

class SendOTPRequest(BaseModel):
    email: EmailStr
    purpose: str = "inscription"   # "inscription" ou "reset_password"

class VerifyOTPRequest(BaseModel):
    email: EmailStr
    code: str

class RegisterWithOTPRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    role: Optional[str] = "recruiter"
    otp_code: str   # Le code OTP reçu par email

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp_code: str
    new_password: str


# ── Routes existantes ─────────────────────────────────────────────────────────

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    """Inscription simple (sans OTP) — conservé pour compatibilité."""
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email déjà utilisé.")
    role = data.role if data.role in ALLOWED_ROLES else "recruiter"
    user = User(
        email=data.email,
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
        role=role,
    )
    db.add(user)
    db.commit()
    return {"message": "Compte créé avec succès.", "role": role}


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Compte désactivé.")
    return TokenResponse(
        access_token=create_access_token({"sub": str(user.id), "role": user.role}),
        refresh_token=create_refresh_token({"sub": str(user.id)}),
        role=user.role,
    )


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(data: RefreshRequest, db: Session = Depends(get_db)):
    payload = verify_token(data.refresh_token, token_type="refresh")
    if not payload:
        raise HTTPException(status_code=401, detail="Refresh token invalide ou expiré.")
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Utilisateur non trouvé.")
    return TokenResponse(
        access_token=create_access_token({"sub": str(user.id), "role": user.role}),
        refresh_token=create_refresh_token({"sub": str(user.id)}),
        role=user.role,
    )


# ── Nouvelles routes OTP ──────────────────────────────────────────────────────

@router.post("/send-otp", status_code=status.HTTP_200_OK)
def send_otp(data: SendOTPRequest, db: Session = Depends(get_db)):
    """
    Envoie un code OTP à 6 chiffres par email.
    - purpose='inscription' : vérifie que l'email n'est pas déjà utilisé
    - purpose='reset_password' : vérifie que l'email existe bien
    """
    if data.purpose == "inscription":
        # Vérifier que l'email n'est pas déjà pris
        existing = db.query(User).filter(User.email == data.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email déjà utilisé.")

    elif data.purpose == "reset_password":
        # Vérifier que le compte existe
        user = db.query(User).filter(User.email == data.email).first()
        if not user:
            # Réponse neutre pour ne pas révéler si l'email existe
            return {"message": "Si cet email existe, vous recevrez un code."}

    else:
        raise HTTPException(status_code=400, detail="Purpose invalide.")

    # Générer et stocker le code
    code = generate_otp()
    store_otp(data.email, code)

    # Envoyer par email
    try:
        send_otp_email(data.email, code, purpose=data.purpose)
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=f"Erreur d'envoi email : {str(e)}")

    return {"message": "Code envoyé par email.", "expires_in_minutes": 10}


@router.post("/verify-otp", status_code=status.HTTP_200_OK)
def check_otp(data: VerifyOTPRequest):
    """Vérifie un code OTP sans effectuer d'action (pour validation en temps réel)."""
    valid = verify_otp(data.email, data.code)
    if not valid:
        raise HTTPException(status_code=400, detail="Code invalide ou expiré.")
    # IMPORTANT : re-stocker le code car verify_otp le supprime
    # On le re-stocke temporairement pour qu'il soit disponible lors du register
    store_otp(data.email, data.code)
    return {"message": "Code valide."}


@router.post("/register-with-otp", status_code=status.HTTP_201_CREATED)
def register_with_otp(data: RegisterWithOTPRequest, db: Session = Depends(get_db)):
    """
    Inscription sécurisée avec vérification OTP.
    Vérifie le code avant de créer le compte.
    """
    # 1. Vérifier le code OTP
    valid = verify_otp(data.email, data.otp_code)
    if not valid:
        raise HTTPException(status_code=400, detail="Code OTP invalide ou expiré.")

    # 2. Vérifier que l'email n'est pas déjà pris
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email déjà utilisé.")

    # 3. Créer le compte
    role = data.role if data.role in ALLOWED_ROLES else "recruiter"
    user = User(
        email=data.email,
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
        role=role,
        is_active=True,
    )
    db.add(user)
    db.commit()

    return {"message": "Compte créé avec succès. Email vérifié ✓", "role": role}


@router.post("/forgot-password", status_code=status.HTTP_200_OK)
def forgot_password(data: SendOTPRequest, db: Session = Depends(get_db)):
    """
    Alias de /send-otp avec purpose='reset_password'.
    Envoie un code de récupération de mot de passe.
    """
    data.purpose = "reset_password"
    return send_otp(data, db)


@router.post("/reset-password", status_code=status.HTTP_200_OK)
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Réinitialise le mot de passe après vérification du code OTP.
    """
    # 1. Vérifier le code OTP
    valid = verify_otp(data.email, data.otp_code)
    if not valid:
        raise HTTPException(status_code=400, detail="Code OTP invalide ou expiré.")

    # 2. Trouver l'utilisateur
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé.")

    # 3. Valider le nouveau mot de passe
    if len(data.new_password) < 8:
        raise HTTPException(status_code=400, detail="Le mot de passe doit contenir au moins 8 caractères.")

    # 4. Mettre à jour le mot de passe
    user.hashed_password = hash_password(data.new_password)
    db.commit()

    return {"message": "Mot de passe réinitialisé avec succès."}