import random
import string
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
from typing import Dict, Tuple
from app.config import settings

# ── Stockage en mémoire des codes OTP ────────────────────────────────────────
# Format : { "email": (code, expiration_datetime) }
# En production, utiliser Redis à la place
_otp_store: Dict[str, Tuple[str, datetime]] = {}

OTP_EXPIRE_MINUTES = 10  # Code valide 10 minutes


def generate_otp() -> str:
    """Génère un code OTP à 6 chiffres."""
    return ''.join(random.choices(string.digits, k=6))


def store_otp(email: str, code: str):
    """Stocke le code OTP avec son expiration."""
    expiration = datetime.utcnow() + timedelta(minutes=OTP_EXPIRE_MINUTES)
    _otp_store[email.lower()] = (code, expiration)


def verify_otp(email: str, code: str) -> bool:
    """Vérifie si le code OTP est valide et non expiré."""
    email = email.lower()
    if email not in _otp_store:
        return False
    stored_code, expiration = _otp_store[email]
    if datetime.utcnow() > expiration:
        del _otp_store[email]  # Nettoyer le code expiré
        return False
    if stored_code != code:
        return False
    # Code valide — le supprimer après usage (usage unique)
    del _otp_store[email]
    return True


def send_otp_email(email: str, code: str, purpose: str = "inscription"):
    """
    Envoie le code OTP par email via Gmail SMTP.
    purpose: 'inscription' ou 'reset_password'
    """
    if purpose == "inscription":
        subject = "🔐 Vérification de votre compte RecruitIA"
        body_html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f8fafc;">
          <div style="background: white; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0;">

            <div style="text-align: center; margin-bottom: 28px;">
              <div style="background: #1d4ed8; width: 56px; height: 56px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                <span style="font-size: 24px;">🔐</span>
              </div>
              <h1 style="color: #0f172a; font-size: 22px; margin: 0; font-weight: 700;">Vérifiez votre email</h1>
              <p style="color: #64748b; font-size: 14px; margin: 8px 0 0;">RecruitIA — Plateforme de recrutement intelligente</p>
            </div>

            <p style="color: #374151; font-size: 15px; line-height: 1.6; margin-bottom: 24px;">
              Merci de vous inscrire sur RecruitIA. Voici votre code de vérification :
            </p>

            <div style="background: #eff6ff; border: 2px dashed #3b82f6; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
              <span style="font-size: 40px; font-weight: 800; color: #1d4ed8; letter-spacing: 12px;">{code}</span>
            </div>

            <p style="color: #64748b; font-size: 13px; line-height: 1.6; margin-bottom: 8px;">
              ⏱ Ce code est valable <strong>10 minutes</strong>.
            </p>
            <p style="color: #64748b; font-size: 13px; line-height: 1.6;">
              Si vous n'avez pas demandé ce code, ignorez cet email.
            </p>

            <div style="border-top: 1px solid #e2e8f0; margin-top: 24px; padding-top: 16px; text-align: center;">
              <p style="color: #94a3b8; font-size: 12px;">© 2026 RecruitIA · Tous droits réservés</p>
            </div>
          </div>
        </div>
        """
    else:  # reset_password
        subject = "🔑 Réinitialisation de votre mot de passe RecruitIA"
        body_html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #f8fafc;">
          <div style="background: white; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0;">

            <div style="text-align: center; margin-bottom: 28px;">
              <div style="background: #dc2626; width: 56px; height: 56px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                <span style="font-size: 24px;">🔑</span>
              </div>
              <h1 style="color: #0f172a; font-size: 22px; margin: 0; font-weight: 700;">Réinitialiser votre mot de passe</h1>
              <p style="color: #64748b; font-size: 14px; margin: 8px 0 0;">RecruitIA — Plateforme de recrutement intelligente</p>
            </div>

            <p style="color: #374151; font-size: 15px; line-height: 1.6; margin-bottom: 24px;">
              Vous avez demandé à réinitialiser votre mot de passe. Voici votre code de vérification :
            </p>

            <div style="background: #fef2f2; border: 2px dashed #ef4444; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
              <span style="font-size: 40px; font-weight: 800; color: #dc2626; letter-spacing: 12px;">{code}</span>
            </div>

            <p style="color: #64748b; font-size: 13px; line-height: 1.6; margin-bottom: 8px;">
              ⏱ Ce code est valable <strong>10 minutes</strong>.
            </p>
            <p style="color: #64748b; font-size: 13px; line-height: 1.6;">
              Si vous n'avez pas demandé cette réinitialisation, ignorez cet email. Votre compte reste sécurisé.
            </p>

            <div style="border-top: 1px solid #e2e8f0; margin-top: 24px; padding-top: 16px; text-align: center;">
              <p style="color: #94a3b8; font-size: 12px;">© 2026 RecruitIA · Tous droits réservés</p>
            </div>
          </div>
        </div>
        """

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"]    = settings.GMAIL_USER
        msg["To"]      = email

        msg.attach(MIMEText(body_html, "html"))

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(settings.GMAIL_USER, settings.GMAIL_APP_PASSWORD)
            server.sendmail(settings.GMAIL_USER, email, msg.as_string())

    except Exception as e:
        raise RuntimeError(f"Erreur envoi email : {e}")