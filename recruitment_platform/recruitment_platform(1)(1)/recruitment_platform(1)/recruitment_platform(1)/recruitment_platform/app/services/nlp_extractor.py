import re
import spacy
from typing import Dict, List, Any

# Charger le modèle spaCy (télécharger avec : python -m spacy download fr_core_news_sm)
try:
    nlp = spacy.load("fr_core_news_sm")
except OSError:
    try:
        nlp = spacy.load("en_core_web_sm")
    except OSError:
        nlp = None  # Modèle non installé, dégradé gracieux

SKILL_KEYWORDS = {
    "languages":    ["python", "javascript", "typescript", "java", "c++", "c#", "go", "rust", "php", "ruby", "swift", "kotlin", "scala", "r"],
    "frameworks":   ["fastapi", "django", "flask", "react", "vue", "angular", "next.js", "spring", "laravel", "express", "nestjs", "pytorch", "tensorflow"],
    "databases":    ["postgresql", "mysql", "mongodb", "redis", "elasticsearch", "sqlite", "oracle", "cassandra"],
    "cloud":        ["aws", "azure", "gcp", "docker", "kubernetes", "terraform", "ci/cd", "github actions"],
    "nlp_ml":       ["spacy", "huggingface", "transformers", "scikit-learn", "pandas", "numpy", "bert", "llm", "rag"],
    "tools":        ["git", "linux", "postman", "jira", "confluence", "figma", "vs code"],
}

ALL_SKILLS = {skill for group in SKILL_KEYWORDS.values() for skill in group}


class NLPExtractor:
    def extract(self, text: str) -> Dict[str, Any]:
        """Extrait toutes les informations clés d'un texte de CV."""
        text_lower = text.lower()
        return {
            "name":       self._extract_name(text),
            "email":      self._extract_email(text),
            "phone":      self._extract_phone(text),
            "skills":     self._extract_skills(text_lower),
            "experience": self._extract_experience(text),
            "education":  self._extract_education(text),
            "languages":  self._extract_spoken_languages(text),
        }

    def _extract_email(self, text: str) -> str:
        match = re.search(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}", text)
        return match.group(0) if match else ""

    def _extract_phone(self, text: str) -> str:
        match = re.search(r"(\+?\d[\d\s.\-()]{8,15}\d)", text)
        return match.group(0).strip() if match else ""

    def _extract_name(self, text: str) -> str:
        """Utilise spaCy NER pour trouver le nom, sinon prend la première ligne non-vide."""
        if nlp:
            doc = nlp(text[:500])  # Analyser le début du CV
            for ent in doc.ents:
                if ent.label_ == "PER":
                    return ent.text.strip()
        lines = [l.strip() for l in text.split("\n") if l.strip()]
        return lines[0] if lines else "Inconnu"

    def _extract_skills(self, text_lower: str) -> List[str]:
        found = []
        for skill in ALL_SKILLS:
            if re.search(r"\b" + re.escape(skill) + r"\b", text_lower):
                found.append(skill)
        return sorted(found)

    def _extract_experience(self, text: str) -> List[Dict]:
        """Extraction simple basée sur des patterns de titre de poste et années."""
        experiences = []
        job_patterns = [
            r"(développeur|developer|ingénieur|engineer|data scientist|chef de projet|lead|manager|analyst)[^\n]{0,80}",
        ]
        year_pattern = r"\b(20\d{2})\s*[-–]\s*(20\d{2}|présent|present|aujourd'hui)\b"
        for pattern in job_patterns:
            for match in re.finditer(pattern, text, re.IGNORECASE):
                title = match.group(0).strip()
                # Chercher les années dans les 200 chars autour
                context = text[max(0, match.start()-100):match.end()+100]
                year_match = re.search(year_pattern, context, re.IGNORECASE)
                experiences.append({
                    "title": title[:100],
                    "years": year_match.group(0) if year_match else None,
                })
        return experiences[:5]  # Max 5 expériences

    def _extract_education(self, text: str) -> List[Dict]:
        degrees = []
        degree_patterns = [
            (r"\b(master|m2|m1|msc)\b[^\n]{0,80}", "Master"),
            (r"\b(licence|bachelor|bsc|bac\+3)\b[^\n]{0,80}", "Licence"),
            (r"\b(doctorat|phd)\b[^\n]{0,80}", "Doctorat"),
            (r"\b(bts|dut|bac\+2)\b[^\n]{0,80}", "BTS/DUT"),
            (r"\b(ingénieur|école d'ingénieur|grande école)\b[^\n]{0,80}", "Diplôme Ingénieur"),
        ]
        for pattern, degree_type in degree_patterns:
            for match in re.finditer(pattern, text, re.IGNORECASE):
                degrees.append({"degree": degree_type, "detail": match.group(0).strip()[:120]})
        return degrees[:3]

    def _extract_spoken_languages(self, text: str) -> List[str]:
        spoken = []
        known_langs = {
            "français": "Français", "french": "Français",
            "anglais": "Anglais", "english": "Anglais",
            "arabe": "Arabe", "arabic": "Arabe",
            "espagnol": "Espagnol", "spanish": "Espagnol",
            "allemand": "Allemand", "german": "Allemand",
        }
        text_lower = text.lower()
        for key, label in known_langs.items():
            if key in text_lower and label not in spoken:
                spoken.append(label)
        return spoken
