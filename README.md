# ResuMatch 

> **AI-powered resume screening and ATS optimisation platform**

ResuMatch automates the gap between a candidate's resume and a job description using NLP — no expensive LLM APIs required for core scoring. Upload a resume, paste a job description, and get an instant ATS compatibility score with actionable keyword feedback, skill-coverage charts, and an optional AI-generated resume rewrite powered by Groq's free-tier models.

---

## ✨ Features

### Candidate Mode
- Upload resume as **PDF, DOCX, or TXT** — or paste raw text
- Upload or paste a **job description** in the same formats
- Receive an **ATS compatibility score (0–100%)** with a colour-coded label
- **Radar chart** comparing skill coverage across 10 professional domains
- **Donut chart** showing matched vs. missing vs. extra keywords
- Matched and missing keywords organised **by category**
- Rule-based, targeted **improvement suggestions**
- One-click **AI resume rewrite** via Groq (LLaMA / Mixtral)

### Recruiter Mode
- Upload **one job description + multiple candidate resumes** simultaneously
- Candidates **auto-ranked** from highest to lowest ATS score
- Per-candidate matched/missing keyword breakdown
- Summary panel: total candidates, top score, average score, candidates above 50%
- **Export full ranked table** to a timestamped CSV in one click

### AI Resume Improvement
- Integrates with the **Groq free-tier API** (no OpenAI cost)
- Auto-selects from a priority model list with graceful fallback
- Returns a structured rewrite with standard section headers, ready to copy or download as `.docx`

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python, Flask ≥3.0 |
| **NLP** | spaCy (tokenisation, lemmatisation, NER), scikit-learn (TF-IDF, cosine similarity), NLTK |
| **File Parsing** | pdfplumber (PDF), python-docx (DOCX) |
| **Frontend** | Vanilla HTML5, CSS3, JavaScript — no build step required |
| **Charts** | Native SVG + HTML5 Canvas (no charting library dependency) |
| **AI Rewrite** | Groq API — llama-3.1-8b-instant → llama3-8b-8192 → mixtral-8x7b-32768 → gemma2-9b-it |
| **Export** | pandas → CSV |

---

## 📁 Project Structure

```
resumatch/
├── app.py                        # Flask backend — API routes
├── requirements.txt
├── .env                          # GROQ_API_KEY (optional)
├── templates/
│   └── index.html                # Single-page application
├── static/
│   ├── css/
│   │   └── style.css             # Full responsive design system (~39 KB)
│   ├── js/
│   │   ├── main.js               # Candidate mode logic + chart rendering (~27 KB)
│   │   ├── builder.js            # AI resume builder + DOCX export (~32 KB)
│   │   ├── auth.js               # Authentication & session management (~15 KB)
│   │   ├── main_patch.js         # Incremental patches (~2.8 KB)
│   │   └── docx.umd.js           # Bundled docx.js for client-side Word generation
│   └── img/
│       └── logo.png
├── modules/
│   ├── extractor.py              # Multi-format file ingestion + candidate name extraction
│   ├── preprocessor.py           # Full NLP cleaning pipeline
│   ├── scorer.py                 # TF-IDF vectorisation + cosine similarity
│   ├── keyword_analyzer.py       # Domain keyword gap analysis + suggestions
│   ├── skill_dict.py             # Static skill taxonomy (10 domains, 150+ terms)
│   ├── exporter.py               # CSV export via pandas
│   └── __init__.py
└── data/                         # Sample resumes and job description for testing
    ├── resume_high_match.pdf
    ├── resume_medium_match.pdf
    ├── resume_low_match.pdf
    └── sample_jd.txt
```

---

## 🚀 Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/your-username/resumatch.git
cd resumatch
```

### 2. Install dependencies
```bash
pip install -r requirements.txt
python -m spacy download en_core_web_sm
```

### 3. (Optional) Add a Groq API key for AI resume rewriting
```bash
echo "GROQ_API_KEY=gsk_..." > .env
```
Get a free key at [console.groq.com](https://console.groq.com).

### 4. Run the development server
```bash
python app.py
```

Open [http://localhost:5000](http://localhost:5000) in your browser.

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/candidate` | Single resume vs. JD analysis — returns ATS score, keyword gaps, chart data, suggestions |
| `POST` | `/api/recruiter` | One JD + multiple resumes — returns ranked candidates with per-candidate gaps |
| `POST` | `/api/extract-text` | Extract and return plain text from an uploaded file |
| `POST` | `/api/improve-resume` | Send resume + JD to Groq; returns ATS-optimised rewrite |
| `POST` | `/api/export-csv` | Accept recruiter results JSON; stream a timestamped CSV attachment |
| `GET`  | `/api/test-groq` | Validate `GROQ_API_KEY` and list available Groq models |

### `/api/candidate` — Form fields
| Field | Type | Description |
|---|---|---|
| `resume_file` | File | Resume as PDF / DOCX / TXT |
| `resume_text` | String | Resume as raw pasted text (alternative) |
| `jd_file` | File | Job description as PDF / DOCX / TXT |
| `jd_text` | String | Job description as raw pasted text (alternative) |

### `/api/recruiter` — Form fields
| Field | Type | Description |
|---|---|---|
| `jd_file` / `jd_text` | File / String | Single job description |
| `resume_files` | File[] | Multiple candidate resume files |

---

## 📊 Scoring Methodology

### TF-IDF Cosine Similarity (Primary Score)
Both texts are processed through the full NLP pipeline (cleaning → tokenisation → stopword removal → lemmatisation), then vectorised together with `TfidfVectorizer`. Cosine similarity is computed and scaled to a 0–100 integer percentage.

```
score = cos(θ) = (v_JD · v_resume) / (‖v_JD‖ · ‖v_resume‖)
```

### Score Interpretation
| Range | Label | Meaning |
|---|---|---|
| 75–100% | ✅ Excellent Match | Strong alignment; minor keyword gaps remain |
| 55–74% | 🟢 Good Match | Solid foundation; targeted additions improve score |
| 35–54% | 🟡 Moderate Match | Partial match; skills section needs enrichment |
| 20–34% | 🟠 Weak Match | Significant gaps; resume requires targeted rewriting |
| 0–19%  | 🔴 Poor Match | Low compatibility; a role-specific version recommended |

### Keyword Coverage Score
```
kw_pct = |JD keywords ∩ resume keywords| / |JD keywords| × 100
```
Displayed alongside the primary score for domain-level granularity.

---

## 🗂️ Skill Taxonomy

Keyword analysis spans **10 professional domains** (~150+ curated terms):

| Domain | Examples |
|---|---|
| Programming Languages | Python, Java, JavaScript, TypeScript, Go, Rust, Swift |
| Web Technologies | React, Angular, Vue, Django, Flask, Node.js, GraphQL |
| Databases | SQL, PostgreSQL, MongoDB, Redis, Elasticsearch, Firebase |
| ML / AI | TensorFlow, PyTorch, scikit-learn, NLP, BERT, XGBoost |
| Data Skills | Tableau, Power BI, ETL, Spark, Hadoop, A/B Testing |
| Cloud & DevOps | AWS, Azure, GCP, Docker, Kubernetes, CI/CD, Terraform |
| Cybersecurity | Penetration Testing, Encryption, SIEM, OAuth, SSL/TLS |
| Soft Skills | Communication, Leadership, Problem Solving, Teamwork |
| Engineering General | Algorithms, Data Structures, OOP, System Design |
| Domain Knowledge | FinTech, EdTech, Healthcare, SaaS, ERP, E-commerce |

---

## ⚙️ Configuration

| Parameter | Default | Description |
|---|---|---|
| `MAX_CONTENT_LENGTH` | 16 MB | Maximum upload file size |
| `ALLOWED_EXTENSIONS` | pdf, docx, txt | Accepted file formats |
| `GROQ_API_KEY` | *(none)* | Free-tier key from console.groq.com |
| `debug` | `True` | Flask debug mode — **disable in production** |
| Port | `5000` | Default Flask port |

---

## 📋 Requirements

```
Flask>=3.0.0
pdfplumber>=0.10.3
python-docx>=1.1.0
spacy>=3.7.4
scikit-learn>=1.4.0
pandas>=2.2.0
nltk>=3.8.1
werkzeug>=3.0.0
requests>=2.31.0
groq
python-dotenv
```

---
