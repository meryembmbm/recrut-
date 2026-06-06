import os
import uuid
import aiofiles
from fastapi import UploadFile
from app.config import settings
from typing import List


class FileProcessor:
    def __init__(self):
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    async def save_upload(self, file: UploadFile) -> str:
        """Sauvegarde le fichier uploadé et retourne son chemin."""
        ext = os.path.splitext(file.filename)[1].lower()
        unique_name = f"{uuid.uuid4().hex}{ext}"
        dest_path = os.path.join(settings.UPLOAD_DIR, unique_name)

        async with aiofiles.open(dest_path, "wb") as out_file:
            content = await file.read()
            if len(content) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
                raise ValueError(f"Fichier trop volumineux (max {settings.MAX_FILE_SIZE_MB} Mo).")
            await out_file.write(content)

        return dest_path

    def extract_text(self, filepath: str) -> str:
        """Extrait tout le texte d'un PDF ou DOCX (texte brut complet)."""
        ext = os.path.splitext(filepath)[1].lower()
        if ext == ".pdf":
            pages = self._extract_pdf_pages(filepath)
            return "\n".join(pages)
        elif ext == ".docx":
            return self._extract_docx(filepath)
        raise ValueError(f"Format non supporté : {ext}")

    def extract_cv_texts(self, filepath: str) -> List[str]:
        """
        ✅ NOUVEAU : Détecte si le PDF contient plusieurs CVs (un par page)
        et retourne une liste de textes — un texte par CV détecté.
        Si le PDF est un seul CV multi-pages, retourne une liste avec un seul élément.
        """
        ext = os.path.splitext(filepath)[1].lower()
        if ext != ".pdf":
            # DOCX = toujours un seul CV
            return [self.extract_text(filepath)]

        pages = self._extract_pdf_pages(filepath)
        if not pages:
            return []

        # Heuristique : si chaque page contient un email différent → plusieurs CVs
        import re
        email_pattern = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")

        emails_per_page = []
        for page in pages:
            emails = email_pattern.findall(page)
            emails_per_page.append(set(emails))

        # Vérifier si chaque page a un email unique différent
        all_emails = [list(e)[0] if e else None for e in emails_per_page]
        unique_emails = [e for e in all_emails if e]

        # Si autant d'emails uniques que de pages → un CV par page
        if len(unique_emails) == len(pages) and len(set(unique_emails)) == len(pages):
            return pages  # Chaque page = un CV séparé

        # Sinon : grouper les pages par CV en cherchant les séparateurs
        # Un nouveau CV commence quand une page a un email différent de la précédente
        cv_texts = []
        current_cv_pages = []
        current_email = None

        for i, (page, email) in enumerate(zip(pages, all_emails)):
            if email and email != current_email and current_cv_pages:
                # Nouvelle personne détectée → sauvegarder le CV précédent
                cv_texts.append("\n".join(current_cv_pages))
                current_cv_pages = [page]
                current_email = email
            else:
                current_cv_pages.append(page)
                if email:
                    current_email = email

        # Ajouter le dernier CV
        if current_cv_pages:
            cv_texts.append("\n".join(current_cv_pages))

        return cv_texts if cv_texts else ["\n".join(pages)]

    def _extract_pdf_pages(self, filepath: str) -> List[str]:
        """Extrait le texte page par page."""
        try:
            import PyPDF2
            pages = []
            with open(filepath, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                for page in reader.pages:
                    text = page.extract_text() or ""
                    if text.strip():
                        pages.append(text)
            return pages
        except Exception as e:
            raise RuntimeError(f"Erreur extraction PDF : {e}")

    def _extract_docx(self, filepath: str) -> str:
        try:
            from docx import Document
            doc = Document(filepath)
            return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        except Exception as e:
            raise RuntimeError(f"Erreur extraction DOCX : {e}")