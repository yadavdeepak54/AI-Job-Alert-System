import math
from typing import List, Dict, Any, Optional
from app.utils.config import settings

# Global model cache
_transformer_model = None

def get_sentence_transformer():
    """Lazily load SentenceTransformer model locally with graceful fallback."""
    global _transformer_model
    if _transformer_model is None:
        try:
            from sentence_transformers import SentenceTransformer
            _transformer_model = SentenceTransformer(settings.EMBEDDING_MODEL_NAME)
        except Exception:
            _transformer_model = "fallback"
    return _transformer_model

def cosine_similarity_pure(vec_a: List[float], vec_b: List[float]) -> float:
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)

def token_fallback_embedding(text: str) -> List[float]:
    """Pure-python deterministic token-hash vector (128 dimensions)."""
    words = text.lower().split()
    vec = [0.0] * 128
    if not words:
        return vec
    for w in words:
        idx = abs(hash(w)) % 128
        vec[idx] += 1.0
    norm = math.sqrt(sum(x * x for x in vec))
    if norm > 0:
        vec = [x / norm for x in vec]
    return vec

def calculate_semantic_similarity(candidate_text: str, job_text: str) -> float:
    """Calculate semantic similarity between candidate profile and job description (0.0 to 1.0)."""
    if not candidate_text.strip() or not job_text.strip():
        return 0.0
    
    model = get_sentence_transformer()
    if model != "fallback":
        try:
            embeddings = model.encode([candidate_text[:1500], job_text[:2000]])
            try:
                import numpy as np
                sim = float(np.dot(embeddings[0], embeddings[1]) / (np.linalg.norm(embeddings[0]) * np.linalg.norm(embeddings[1])))
            except Exception:
                sim = cosine_similarity_pure(list(embeddings[0]), list(embeddings[1]))
            return max(0.0, min(1.0, (sim + 1.0) / 2.0 if sim < 0 else sim))
        except Exception as e:
            print(f"Error encoding embeddings: {e}")
    
    # Pure Python vector fallback
    va = token_fallback_embedding(candidate_text)
    vb = token_fallback_embedding(job_text)
    sim = cosine_similarity_pure(va, vb)
    return max(0.0, min(1.0, sim))

def calculate_skill_match_score(candidate_skills: List[str], job_skills: List[str]) -> float:
    """Calculate skill overlap score (0.0 to 1.0)."""
    if not job_skills:
        return 0.5 if candidate_skills else 0.3
    
    cand_lower = {s.lower().strip() for s in candidate_skills if s.strip()}
    job_lower = {s.lower().strip() for s in job_skills if s.strip()}
    
    if not cand_lower:
        return 0.0
    
    intersection = cand_lower.intersection(job_lower)
    return len(intersection) / len(job_lower)

def calculate_role_match_score(preferred_roles: Optional[str], candidate_title: Optional[str], job_title: str) -> float:
    """Match preferred candidate roles and current title with job title."""
    if not job_title:
        return 0.0
    
    target = job_title.lower()
    candidates = []
    if preferred_roles:
        candidates.extend([r.strip().lower() for r in preferred_roles.split(",") if r.strip()])
    if candidate_title:
        candidates.append(candidate_title.lower().strip())
        
    if not candidates:
        return 0.5
    
    best_score = 0.0
    for r in candidates:
        if r in target:
            return 1.0
        r_words = set(r.split())
        t_words = set(target.split())
        if r_words and t_words:
            overlap = len(r_words.intersection(t_words)) / max(len(r_words), 1)
            best_score = max(best_score, overlap)
            
    return min(1.0, best_score)

def calculate_location_match_score(preferred_locations: Optional[str], job_location: str, employment_type: Optional[str]) -> float:
    """Check location and remote compatibility (0.0 to 1.0)."""
    if not job_location:
        return 0.5
    
    job_loc_lower = job_location.lower()
    if "remote" in job_loc_lower or (employment_type and "remote" in employment_type.lower()):
        return 1.0
    
    if not preferred_locations:
        return 0.7
    
    locs = [l.strip().lower() for l in preferred_locations.split(",") if l.strip()]
    for loc in locs:
        if loc in job_loc_lower or job_loc_lower in loc:
            return 1.0
        if "remote" in loc:
            return 0.9
            
    return 0.3

def compute_hybrid_match(
    candidate_profile_text: str,
    candidate_skills: List[str],
    preferred_roles: Optional[str],
    candidate_title: Optional[str],
    preferred_locations: Optional[str],
    candidate_employment_type: Optional[str],
    job_title: str,
    job_description: str,
    job_skills: List[str],
    job_location: str,
    weights: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    w = weights or {
        "similarity": settings.SIMILARITY_WEIGHT,
        "skills": settings.SKILLS_WEIGHT,
        "role": settings.ROLE_WEIGHT,
        "location": settings.LOCATION_WEIGHT
    }

    full_job_text = f"{job_title}. {job_description}"
    semantic_score = calculate_semantic_similarity(candidate_profile_text, full_job_text)
    skill_score = calculate_skill_match_score(candidate_skills, job_skills)
    role_score = calculate_role_match_score(preferred_roles, candidate_title, job_title)
    location_score = calculate_location_match_score(preferred_locations, job_location, candidate_employment_type)

    total_score = (
        (semantic_score * w["similarity"]) +
        (skill_score * w["skills"]) +
        (role_score * w["role"]) +
        (location_score * w["location"])
    ) * 100.0

    total_score = round(max(0.0, min(100.0, total_score)), 1)

    matching_skills = [s for s in candidate_skills if s.lower() in [js.lower() for js in job_skills]]
    explanation_parts = []
    if matching_skills:
        explanation_parts.append(f"Matching skills: {', '.join(matching_skills[:5])}")
    if role_score >= 0.7:
        explanation_parts.append(f"Strong role alignment with '{job_title}'")
    if location_score >= 0.8:
        explanation_parts.append(f"Location compatible ({job_location})")
    explanation_parts.append(f"Semantic relevance: {round(semantic_score * 100)}%")

    explanation = "; ".join(explanation_parts)

    return {
        "score": total_score,
        "semantic_score": round(semantic_score * 100, 1),
        "skill_score": round(skill_score * 100, 1),
        "role_score": round(role_score * 100, 1),
        "location_score": round(location_score * 100, 1),
        "explanation": explanation,
        "matched_skills": matching_skills
    }
