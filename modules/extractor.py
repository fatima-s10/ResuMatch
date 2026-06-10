
# modules/extractor.py
# Text extraction from PDF, DOCX, TXT files

import re


# ─── RAW EXTRACTION (newlines preserved) ─────────────────────────────────────

def _raw_text_from_pdf(file_obj) -> str:
    text_parts = []
    try:
        import pdfplumber
        # Werkzeug FileStorage: seek to start before reading
        if hasattr(file_obj, 'seek'):
            file_obj.seek(0)
        with pdfplumber.open(file_obj) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(page_text)
    except Exception as e:
        return ""
    return "\n".join(text_parts)


def _raw_text_from_docx(file_obj) -> str:
    try:
        import docx
        if hasattr(file_obj, 'seek'):
            file_obj.seek(0)
        doc = docx.Document(file_obj)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        # Also grab text from tables
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        paragraphs.append(cell.text.strip())
        return "\n".join(paragraphs)
    except Exception as e:
        return ""


def _raw_text_from_txt(file_obj) -> str:
    try:
        if hasattr(file_obj, 'seek'):
            file_obj.seek(0)
        raw = file_obj.read()
        if isinstance(raw, bytes):
            return raw.decode("utf-8", errors="ignore")
        return raw
    except Exception:
        return ""


# ─── PUBLIC EXTRACTION (normalized for NLP) ──────────────────────────────────

def extract_text_from_file(file_obj) -> str:
    """
    Extract and normalize text from PDF, DOCX, or TXT.
    Works with Werkzeug FileStorage (.filename) and plain file objects (.name).
    """
    # Support both Werkzeug FileStorage (.filename) and plain file objects (.name)
    filename = ""
    if hasattr(file_obj, 'filename') and file_obj.filename:
        filename = file_obj.filename.lower()
    elif hasattr(file_obj, 'name') and file_obj.name:
        filename = file_obj.name.lower()

    if filename.endswith(".pdf"):
        raw = _raw_text_from_pdf(file_obj)
    elif filename.endswith(".docx"):
        raw = _raw_text_from_docx(file_obj)
    elif filename.endswith(".txt"):
        raw = _raw_text_from_txt(file_obj)
    else:
        return ""

    # Attach raw text so get_candidate_name can use it
    try:
        file_obj._raw_text = raw
    except Exception:
        pass

    normalized = re.sub(r'\s+', ' ', raw).strip()
    return normalized


def extract_text_from_string(text: str) -> str:
    """Normalize raw text input from a text area."""
    return re.sub(r'\s+', ' ', text).strip()


# ─── NAME EXTRACTION ─────────────────────────────────────────────────────────

BLACKLIST = {
    "java", "python", "resume", "curriculum", "vitae", "cv", "objective",
    "summary", "profile", "experience", "education", "skills", "contact",
    "javascript", "typescript", "react", "node", "html", "css", "sql",
    "linux", "windows", "android", "ios", "swift", "kotlin", "scala",
    "ruby", "rails", "django", "flask", "spring", "docker", "kubernetes",
    "aws", "azure", "gcp", "git", "github", "gitlab", "figma", "jira",
    "agile", "scrum", "developer", "engineer", "designer", "manager",
    "senior", "junior", "intern", "lead", "architect", "analyst",
    "bachelor", "master", "university", "college", "institute", "lahore",
    "karachi", "islamabad", "pakistan", "email", "phone", "address",
    "linkedin", "portfolio", "references", "available", "tensorflow",
    "scikit", "pandas", "numpy", "keras", "spacy", "nltk", "postgresql",
    "mysql", "mongodb", "redis", "jupyter", "apache", "kafka", "programming",
    "machine", "learning", "analysis", "sentiment", "classification",
}


def extract_name_from_text(raw_text: str) -> str:
    if not raw_text:
        return ""

    # Strategy 1: explicit label
    label_match = re.search(
        r'(?:^|\n)\s*(?:name|full name|candidate name)\s*[:\-]\s*([A-Za-z]+(?: [A-Za-z]+){1,3})',
        raw_text, re.IGNORECASE
    )
    if label_match:
        return label_match.group(1).strip().title()

    # Strategy 2: first lines heuristic
    lines = [l.strip() for l in raw_text.split('\n') if l.strip()]
    for line in lines[:5]:
        clean = re.sub(r'[\w\.-]+@[\w\.-]+', '', line)
        clean = re.sub(r'https?://\S+', '', clean)
        clean = re.sub(r'[\d\+\(\)\|\-\/]', '', clean)
        clean = re.sub(r'[^A-Za-z\s]', '', clean).strip()
        words = clean.split()
        if 2 <= len(words) <= 4:
            all_alpha    = all(re.match(r'^[A-Za-z]+$', w) for w in words)
            mostly_title = sum(1 for w in words if w[0].isupper()) >= len(words) - 1
            no_blacklist = not any(w.lower() in BLACKLIST for w in words)
            if all_alpha and mostly_title and no_blacklist:
                return ' '.join(words).title()

    # Strategy 3: spaCy NER
    try:
        import spacy
        nlp     = spacy.load("en_core_web_sm")
        snippet = '\n'.join(lines[:10])
        doc     = nlp(snippet)
        for ent in doc.ents:
            if ent.label_ == "PERSON":
                return ent.text.strip().title()
    except Exception:
        pass

    return ""


def get_candidate_name(file_name: str, text: str = "", raw_text: str = "") -> str:
    name = extract_name_from_text(raw_text or text)
    if name:
        return name
    for ext in [".pdf", ".docx", ".txt"]:
        file_name = file_name.replace(ext, "")
    return file_name.replace("_", " ").replace("-", " ").title()
