# modules/keyword_analyzer.py
# Keyword extraction and gap analysis using skill dictionary

from modules.skill_dict import SKILL_DICTIONARY, CATEGORY_LABELS
from modules.preprocessor import clean_text


def _normalize(text: str) -> str:
    return clean_text(text)


def extract_keywords_from_text(text: str) -> dict:
    """
    Cross-reference text against skill dictionary.
    Returns dict: {category: [matched_skills]}
    """
    text_normalized = _normalize(text)
    matched = {}

    for category, skills in SKILL_DICTIONARY.items():
        found = []
        for skill in skills:
            skill_norm = skill.lower()
            # Check for multi-word skills (substring match)
            if skill_norm in text_normalized:
                found.append(skill)
        if found:
            matched[category] = found

    return matched


def compute_keyword_gap(jd_text: str, resume_text: str) -> dict:
    """
    Compare JD keywords vs resume keywords.
    Returns:
      {
        'matched': {category: [skills present in both]},
        'missing': {category: [skills in JD but not in resume]},
        'extra':   {category: [skills in resume but not in JD]},
        'all_jd_keywords': [...],
        'all_resume_keywords': [...],
        'match_count': int,
        'total_jd_count': int
      }
    """
    jd_keywords = extract_keywords_from_text(jd_text)
    resume_keywords = extract_keywords_from_text(resume_text)

    # Flatten to sets for easy comparison
    jd_flat = set()
    for skills in jd_keywords.values():
        jd_flat.update([s.lower() for s in skills])

    resume_flat = set()
    for skills in resume_keywords.values():
        resume_flat.update([s.lower() for s in skills])

    matched = {}
    missing = {}
    extra = {}

    all_categories = set(list(jd_keywords.keys()) + list(resume_keywords.keys()))

    for category in all_categories:
        jd_set = set([s.lower() for s in jd_keywords.get(category, [])])
        res_set = set([s.lower() for s in resume_keywords.get(category, [])])

        cat_matched = jd_set & res_set
        cat_missing = jd_set - res_set
        cat_extra = res_set - jd_set

        if cat_matched:
            matched[category] = sorted(list(cat_matched))
        if cat_missing:
            missing[category] = sorted(list(cat_missing))
        if cat_extra:
            extra[category] = sorted(list(cat_extra))

    return {
        "matched": matched,
        "missing": missing,
        "extra": extra,
        "all_jd_keywords": sorted(list(jd_flat)),
        "all_resume_keywords": sorted(list(resume_flat)),
        "match_count": len(jd_flat & resume_flat),
        "total_jd_count": len(jd_flat)
    }


def generate_improvement_suggestions(gap_data: dict, score_pct: int) -> list:
    """
    Rule-based improvement suggestions based on keyword gaps and score.
    Returns list of suggestion strings.
    """
    suggestions = []
    missing = gap_data.get("missing", {})

    if score_pct < 30:
        suggestions.append(
            "🔴 Your resume has a low match with this job description. "
            "Consider rewriting your summary section to directly mirror keywords from the JD."
        )
    elif score_pct < 55:
        suggestions.append(
            "🟡 Your resume partially matches the JD. Adding targeted keywords in your "
            "skills section could significantly improve your ATS score."
        )
    else:
        suggestions.append(
            "🟢 Strong match! Fine-tune by addressing any missing keywords below."
        )

    # Category-specific suggestions
    if "programming_languages" in missing:
        langs = ", ".join(missing["programming_languages"][:4])
        suggestions.append(
            f"💻 Add missing programming languages to your Skills section: **{langs}**. "
            "Even beginner-level familiarity is worth mentioning."
        )

    if "ml_ai" in missing:
        ml_skills = ", ".join(missing["ml_ai"][:4])
        suggestions.append(
            f"🤖 The JD mentions ML/AI skills not present in your resume: **{ml_skills}**. "
            "Include relevant coursework, projects, or certifications."
        )

    if "web_technologies" in missing:
        web = ", ".join(missing["web_technologies"][:4])
        suggestions.append(
            f"🌐 Missing web technologies: **{web}**. "
            "If you've used these in projects, add them explicitly."
        )

    if "cloud_devops" in missing:
        cloud = ", ".join(missing["cloud_devops"][:3])
        suggestions.append(
            f"☁️ Cloud/DevOps skills are expected: **{cloud}**. "
            "Highlight any exposure through coursework, labs, or personal projects."
        )

    if "databases" in missing:
        db = ", ".join(missing["databases"][:3])
        suggestions.append(
            f"🗄️ Add database skills to your resume: **{db}**."
        )

    if "soft_skills" in missing:
        soft = ", ".join(missing["soft_skills"][:3])
        suggestions.append(
            f"🤝 Soft skills are often ATS-checked too. Consider adding: **{soft}** "
            "in your summary or experience descriptions."
        )

    if not missing:
        suggestions.append(
            "✅ Excellent! Your resume covers all detected skill categories from the JD. "
            "Focus on quantifying your achievements with numbers and impact."
        )

    suggestions.append(
        "📝 General tip: Use the exact terminology from the job description wherever possible — "
        "ATS systems often look for exact keyword matches."
    )

    return suggestions
