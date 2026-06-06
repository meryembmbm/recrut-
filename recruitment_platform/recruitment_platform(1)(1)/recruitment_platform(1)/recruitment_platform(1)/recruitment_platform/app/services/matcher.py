from typing import Dict, List
import numpy as np

from app.config import settings


class Matcher:
    def __init__(self):
        self._model = None  # Chargé à la demande (lazy loading)

    @property
    def model(self):
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer
                self._model = SentenceTransformer(settings.SBERT_MODEL)
            except ImportError:
                self._model = None
        return self._model

    def compute_score(self, candidate, job) -> Dict[str, float]:
        """
        Calcule un score global (0.0 → 1.0) et ses 3 composantes :
        - technical  : matching des compétences via Sentence-BERT
        - experience : années d'expérience vs exigences de l'offre
        - education  : niveau de formation
        """
        tech_score = self._score_skills(
            candidate_skills=candidate.skills or [],
            required_skills=job.required_skills or [],
            preferred_skills=job.preferred_skills or [],
        )
        exp_score = self._score_experience(
            candidate_experience=candidate.experience or [],
            min_years=job.min_experience_years or 0,
        )
        edu_score = self._score_education(
            candidate_education=candidate.education or [],
            required_level=job.education_level or "",
        )

        # Pondération : technique 50%, expérience 30%, formation 20%
        global_score = round(tech_score * 0.5 + exp_score * 0.3 + edu_score * 0.2, 4)

        return {
            "global":     global_score,
            "technical":  round(tech_score, 4),
            "experience": round(exp_score, 4),
            "education":  round(edu_score, 4),
        }

    def _score_skills(
        self,
        candidate_skills: List[str],
        required_skills: List[str],
        preferred_skills: List[str],
    ) -> float:
        if not required_skills:
            return 0.5  # Pas d'exigences = score neutre

        candidate_set = {s.lower() for s in candidate_skills}

        # Matching exact
        required_lower = [s.lower() for s in required_skills]
        preferred_lower = [s.lower() for s in preferred_skills]

        required_match = sum(1 for s in required_lower if s in candidate_set)
        preferred_match = sum(1 for s in preferred_lower if s in candidate_set)

        required_ratio  = required_match / len(required_lower) if required_lower else 1.0
        preferred_ratio = preferred_match / len(preferred_lower) if preferred_lower else 0.0

        # Matching sémantique via Sentence-BERT si disponible
        semantic_bonus = 0.0
        if self.model and candidate_skills and required_skills:
            semantic_bonus = self._semantic_similarity(
                " ".join(candidate_skills),
                " ".join(required_skills),
            ) * 0.15  # Bonus max 15%

        score = required_ratio * 0.7 + preferred_ratio * 0.15 + semantic_bonus
        return min(score, 1.0)

    def _score_experience(self, candidate_experience: List[dict], min_years: int) -> float:
        if min_years == 0:
            return 1.0 if candidate_experience else 0.5

        # Compter les années depuis les entrées d'expérience
        total_years = 0
        import re
        for exp in candidate_experience:
            years_str = exp.get("years", "") or ""
            matches = re.findall(r"20(\d{2})", years_str)
            if len(matches) >= 2:
                try:
                    total_years += int(matches[1]) - int(matches[0])
                except ValueError:
                    pass

        if total_years >= min_years:
            return 1.0
        elif total_years == 0:
            return 0.1
        else:
            return round(total_years / min_years, 4)

    def _score_education(self, candidate_education: List[dict], required_level: str) -> float:
        if not required_level or not candidate_education:
            return 0.5

        LEVEL_RANK = {
            "bts": 1, "dut": 1, "bac+2": 1,
            "licence": 2, "bachelor": 2, "bac+3": 2,
            "master": 3, "msc": 3, "bac+5": 3, "ingénieur": 3,
            "doctorat": 4, "phd": 4,
        }

        required_rank = 0
        req_lower = required_level.lower()
        for key, rank in LEVEL_RANK.items():
            if key in req_lower:
                required_rank = rank
                break

        if required_rank == 0:
            return 0.5

        candidate_rank = 0
        for edu in candidate_education:
            degree_lower = edu.get("degree", "").lower()
            for key, rank in LEVEL_RANK.items():
                if key in degree_lower:
                    candidate_rank = max(candidate_rank, rank)

        if candidate_rank >= required_rank:
            return 1.0
        elif candidate_rank == 0:
            return 0.1
        else:
            return round(candidate_rank / required_rank, 4)

    def _semantic_similarity(self, text_a: str, text_b: str) -> float:
        """Cosine similarity entre deux textes via Sentence-BERT."""
        try:
            embeddings = self.model.encode([text_a, text_b], normalize_embeddings=True)
            similarity = float(np.dot(embeddings[0], embeddings[1]))
            return max(0.0, min(similarity, 1.0))
        except Exception:
            return 0.0
