import json
import random
import requests
from typing import List, Dict
from app.config import settings


PROMPT_TEMPLATE = """Tu es un expert RH spécialisé dans le recrutement technique.

Voici le profil d'un candidat :
- Nom : {name}
- Compétences : {skills}
- Expériences : {experience}
- Formation : {education}

Génère exactement 5 questions d'entretien personnalisées pour ce candidat.
Varie les catégories : technique, comportemental, mise en situation, et culture d'entreprise.

Réponds UNIQUEMENT avec un tableau JSON valide, sans texte avant ou après.
Format exact :
[
  {{"question": "...", "category": "technique", "difficulty": "moyen"}},
  {{"question": "...", "category": "comportemental", "difficulty": "facile"}},
  {{"question": "...", "category": "mise en situation", "difficulty": "difficile"}},
  {{"question": "...", "category": "technique", "difficulty": "moyen"}},
  {{"question": "...", "category": "culture", "difficulty": "facile"}}
]"""

FALLBACK_POOL = [
    {"question": "Pouvez-vous décrire un projet technique dont vous êtes particulièrement fier ?", "category": "technique", "difficulty": "moyen"},
    {"question": "Comment gérez-vous les situations de désaccord avec un collègue ou un manager ?", "category": "comportemental", "difficulty": "facile"},
    {"question": "Si vous deviez refactoriser un projet existant, quelle serait votre approche ?", "category": "mise en situation", "difficulty": "difficile"},
    {"question": "Décrivez votre méthode pour apprendre une nouvelle technologie rapidement.", "category": "comportemental", "difficulty": "facile"},
    {"question": "Quelle est, selon vous, la compétence la plus importante pour réussir dans ce poste ?", "category": "culture", "difficulty": "facile"},
    {"question": "Comment priorisez-vous vos tâches quand plusieurs urgences arrivent en même temps ?", "category": "comportemental", "difficulty": "moyen"},
    {"question": "Décrivez une situation où vous avez dû apprendre rapidement une nouvelle technologie.", "category": "mise en situation", "difficulty": "moyen"},
    {"question": "Comment assurez-vous la qualité de votre code en équipe ?", "category": "technique", "difficulty": "moyen"},
    {"question": "Qu'est-ce qui vous motive le plus dans votre travail au quotidien ?", "category": "culture", "difficulty": "facile"},
    {"question": "Avez-vous déjà géré un projet de A à Z ? Quelle a été votre plus grande difficulté ?", "category": "mise en situation", "difficulty": "difficile"},
    {"question": "Comment gérez-vous les deadlines serrées ?", "category": "comportemental", "difficulty": "moyen"},
    {"question": "Quelle architecture choisiriez-vous pour une API à fort trafic ?", "category": "technique", "difficulty": "difficile"},
    {"question": "Comment expliquez-vous un concept technique complexe à un non-technicien ?", "category": "comportemental", "difficulty": "moyen"},
    {"question": "Quelle a été votre plus grande erreur professionnelle et qu'en avez-vous appris ?", "category": "culture", "difficulty": "moyen"},
    {"question": "Comment organisez-vous votre veille technologique ?", "category": "technique", "difficulty": "facile"},
    {"question": "Décrivez une situation où vous avez dû prendre une décision difficile sans toutes les informations.", "category": "mise en situation", "difficulty": "difficile"},
    {"question": "Comment gérez-vous le travail en équipe à distance ?", "category": "comportemental", "difficulty": "facile"},
    {"question": "Quels outils utilisez-vous pour assurer le suivi et la qualité de vos projets ?", "category": "technique", "difficulty": "moyen"},
    {"question": "Qu'est-ce qui vous attire dans notre entreprise et ce poste en particulier ?", "category": "culture", "difficulty": "facile"},
    {"question": "Si un client signale un bug critique en production, quelle est votre procédure ?", "category": "mise en situation", "difficulty": "difficile"},
]


class QuestionGenerator:
    def generate(self, candidate) -> List[Dict]:
        """Génère 5 questions d'entretien via Mistral 7B (Ollama). Fallback si indisponible."""
        prompt = PROMPT_TEMPLATE.format(
            name=candidate.name,
            skills=", ".join(candidate.skills or []) or "Non spécifiées",
            experience=self._format_experience(candidate.experience or []),
            education=self._format_education(candidate.education or []),
        )
        try:
            return self._call_ollama(prompt)
        except Exception as e:
            print(f"[QuestionGenerator] Ollama indisponible ({e}), utilisation du fallback.")
            return self._get_fallback_questions()

    def _get_fallback_questions(self) -> List[Dict]:
        """Retourne 5 questions aléatoires depuis le pool."""
        return random.sample(FALLBACK_POOL, 5)

    def _call_ollama(self, prompt: str) -> List[Dict]:
        response = requests.post(
            f"{settings.OLLAMA_BASE_URL}/api/generate",
            json={
                "model": settings.LLM_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.7,
                    "top_p": 0.9,
                    "num_predict": 1000,
                },
            },
            timeout=60,
        )
        response.raise_for_status()
        raw_text = response.json().get("response", "")
        return self._parse_questions(raw_text)

    def _parse_questions(self, text: str) -> List[Dict]:
        """Parse le JSON retourné par le LLM, robuste aux artefacts."""
        start = text.find("[")
        end   = text.rfind("]") + 1
        if start == -1 or end == 0:
            return self._get_fallback_questions()

        json_str = text[start:end]
        try:
            questions = json.loads(json_str)
            validated = []
            for q in questions[:5]:
                if isinstance(q, dict) and "question" in q:
                    validated.append({
                        "question":   str(q["question"])[:500],
                        "category":   q.get("category", "général"),
                        "difficulty": q.get("difficulty", "moyen"),
                    })
            return validated if validated else self._get_fallback_questions()
        except json.JSONDecodeError:
            return self._get_fallback_questions()

    def _format_experience(self, experiences: list) -> str:
        if not experiences:
            return "Aucune expérience renseignée"
        parts = []
        for exp in experiences[:3]:
            title = exp.get("title", "Poste")
            years = exp.get("years", "")
            parts.append(f"{title} ({years})" if years else title)
        return " | ".join(parts)

    def _format_education(self, education: list) -> str:
        if not education:
            return "Formation non spécifiée"
        return " | ".join(e.get("degree", "") for e in education[:2])