import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings


def send_interview_email(
    candidate_email: str,
    candidate_name: str,
    job_title: str,
    company_name: str,
    interview_date: str,
    interview_time: str,
    interview_type: str,
    duration_minutes: int,
    location: str = None,
    notes: str = None,
):
    """
    Envoie un email de convocation à un entretien au candidat.
    Fonctionne que le candidat ait un compte sur la plateforme ou non.
    """

    type_labels = {
        "presentiel": "En présentiel",
        "visio":      "Visioconférence",
        "telephone":  "Téléphonique",
    }
    type_label = type_labels.get(interview_type, interview_type)

    # Icône et label du lieu selon le type
    if interview_type == "visio":
        location_icon  = "🔗"
        location_label = "Lien de connexion"
    elif interview_type == "presentiel":
        location_icon  = "📍"
        location_label = "Adresse"
    else:
        location_icon  = "📞"
        location_label = "Numéro de téléphone"

    location_html = ""
    if location:
        location_html = f"""
        <tr>
          <td style="padding: 8px 0; color: #64748b; font-size: 14px;">{location_icon} {location_label}</td>
          <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600;">{location}</td>
        </tr>"""

    notes_html = ""
    if notes:
        notes_html = f"""
        <div style="background: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 16px; margin-top: 20px;">
          <p style="color: #92400e; font-size: 13px; font-weight: 600; margin: 0 0 6px;">📝 Instructions particulières</p>
          <p style="color: #78350f; font-size: 14px; margin: 0; line-height: 1.5;">{notes}</p>
        </div>"""

    html = f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="margin:0; padding:0; background:#f1f5f9; font-family: 'Segoe UI', Arial, sans-serif;">
      <div style="max-width: 560px; margin: 40px auto; padding: 0 16px;">

        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2c5364 100%); border-radius: 16px 16px 0 0; padding: 32px; text-align: center;">
          <div style="background: rgba(255,255,255,0.15); width: 56px; height: 56px; border-radius: 14px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
            <span style="font-size: 26px;">📅</span>
          </div>
          <h1 style="color: white; font-size: 22px; margin: 0 0 8px; font-weight: 700;">Convocation à un entretien</h1>
          <p style="color: rgba(255,255,255,0.75); font-size: 14px; margin: 0;">RecruitIA — Plateforme de recrutement</p>
        </div>

        <!-- Body -->
        <div style="background: white; padding: 32px; border-radius: 0 0 16px 16px; border: 1px solid #e2e8f0; border-top: none;">

          <p style="color: #374151; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
            Bonjour <strong>{candidate_name}</strong>,
          </p>
          <p style="color: #374151; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
            Nous avons le plaisir de vous inviter à un entretien pour le poste de
            <strong style="color: #1e3a5f;">{job_title}</strong>
            {f'chez <strong>{company_name}</strong>' if company_name else ''}.
          </p>

          <!-- Détails entretien -->
          <div style="background: #f8fafc; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
            <h2 style="color: #0f172a; font-size: 15px; font-weight: 700; margin: 0 0 16px;">📋 Détails de l'entretien</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #64748b; font-size: 14px; width: 45%;">📅 Date</td>
                <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600;">{interview_date}</td>
              </tr>
              <tr style="border-top: 1px solid #e2e8f0;">
                <td style="padding: 8px 0; color: #64748b; font-size: 14px;">🕐 Heure</td>
                <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600;">{interview_time}</td>
              </tr>
              <tr style="border-top: 1px solid #e2e8f0;">
                <td style="padding: 8px 0; color: #64748b; font-size: 14px;">⏱ Durée</td>
                <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600;">{duration_minutes} minutes</td>
              </tr>
              <tr style="border-top: 1px solid #e2e8f0;">
                <td style="padding: 8px 0; color: #64748b; font-size: 14px;">📋 Format</td>
                <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600;">{type_label}</td>
              </tr>
              {location_html}
            </table>
          </div>

          {notes_html}

          <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 24px 0 0;">
            Merci de confirmer votre présence en répondant à cet email.<br>
            Nous vous souhaitons bonne chance pour cet entretien !
          </p>

          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;">
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0;">
            Cet email a été envoyé via <strong>RecruitIA</strong> — Plateforme de recrutement intelligente.<br>
            Si vous pensez avoir reçu cet email par erreur, veuillez l'ignorer.
          </p>
        </div>
      </div>
    </body>
    </html>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"📅 Convocation entretien — {job_title}"
    msg["From"]    = f"RecruitIA <{settings.GMAIL_USER}>"
    msg["To"]      = candidate_email

    # Version texte simple (fallback)
    text_body = (
        f"Bonjour {candidate_name},\n\n"
        f"Vous êtes convoqué(e) à un entretien pour le poste : {job_title}\n\n"
        f"Date    : {interview_date}\n"
        f"Heure   : {interview_time}\n"
        f"Durée   : {duration_minutes} minutes\n"
        f"Format  : {type_label}\n"
        + (f"Lieu    : {location}\n" if location else "")
        + (f"\nNotes   : {notes}\n" if notes else "")
        + "\nBonne chance !\n\nL'équipe RecruitIA"
    )

    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html, "html", "utf-8"))

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(settings.GMAIL_USER, settings.GMAIL_APP_PASSWORD)
            server.sendmail(settings.GMAIL_USER, candidate_email, msg.as_string())
        print(f"[Email] ✅ Envoyé à {candidate_email}")
    except Exception as e:
        # Ne pas faire planter l'API si l'email échoue
        print(f"[Email] ❌ Erreur envoi à {candidate_email} : {e}")
