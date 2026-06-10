# modules/scorer.py
# TF-IDF vectorization and cosine similarity scoring

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from modules.preprocessor import preprocess


def compute_similarity(jd_text: str, resume_text: str) -> float:
    """
    Compute cosine similarity between a job description and a single resume.
    Both texts are preprocessed before vectorization.
    Returns a float between 0.0 and 1.0.
    """
    jd_processed = preprocess(jd_text)
    resume_processed = preprocess(resume_text)

    if not jd_processed.strip() or not resume_processed.strip():
        return 0.0

    vectorizer = TfidfVectorizer()
    try:
        tfidf_matrix = vectorizer.fit_transform([jd_processed, resume_processed])
        score = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        return float(score)
    except Exception:
        return 0.0


def compute_batch_similarities(jd_text: str, resume_texts: list) -> list:
    """
    Compute cosine similarity between a JD and multiple resumes in one
    vectorizer fit (shared vocabulary space) for fairer comparison.
    Returns a list of floats (same order as resume_texts).
    """
    jd_processed = preprocess(jd_text)
    resumes_processed = [preprocess(r) for r in resume_texts]

    all_docs = [jd_processed] + resumes_processed

    if not jd_processed.strip():
        return [0.0] * len(resume_texts)

    vectorizer = TfidfVectorizer()
    try:
        tfidf_matrix = vectorizer.fit_transform(all_docs)
        jd_vector = tfidf_matrix[0:1]
        resume_vectors = tfidf_matrix[1:]
        scores = cosine_similarity(jd_vector, resume_vectors)[0]
        return [float(s) for s in scores]
    except Exception:
        return [0.0] * len(resume_texts)


def score_to_percent(score: float) -> int:
    """Convert cosine similarity float to integer percentage."""
    return round(score * 100)


def score_label(score_pct: int) -> tuple:
    """Return (label, color) based on score percentage."""
    if score_pct >= 75:
        return "Excellent Match", "#22c55e"
    elif score_pct >= 55:
        return "Good Match", "#84cc16"
    elif score_pct >= 35:
        return "Moderate Match", "#f59e0b"
    elif score_pct >= 20:
        return "Weak Match", "#f97316"
    else:
        return "Poor Match", "#ef4444"
