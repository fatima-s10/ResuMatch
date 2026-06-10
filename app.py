# app.py — ResuMatch Flask Backend

from flask import Flask, render_template, request, jsonify, send_file
import io
import json
import os
from datetime import datetime
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
load_dotenv()

from modules.extractor import extract_text_from_file, extract_text_from_string, get_candidate_name
from modules.preprocessor import preprocess
from modules.scorer import compute_similarity, score_to_percent, score_label
from modules.keyword_analyzer import compute_keyword_gap, generate_improvement_suggestions, extract_keywords_from_text
from modules.exporter import build_recruiter_dataframe, dataframe_to_csv_bytes, get_export_filename
from modules.skill_dict import CATEGORY_LABELS

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max
ALLOWED_EXTENSIONS = {'pdf', 'docx', 'txt'}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/candidate', methods=['POST'])
def candidate_analyze():
    """Analyze a single resume against a job description."""
    try:
        resume_text = ""
        jd_text = ""

        # Get resume
        if 'resume_file' in request.files and request.files['resume_file'].filename:
            f = request.files['resume_file']
            resume_text = extract_text_from_file(f)
        elif request.form.get('resume_text', '').strip():
            resume_text = extract_text_from_string(request.form['resume_text'])

        # Get JD
        if 'jd_file' in request.files and request.files['jd_file'].filename:
            f = request.files['jd_file']
            jd_text = extract_text_from_file(f)
        elif request.form.get('jd_text', '').strip():
            jd_text = extract_text_from_string(request.form['jd_text'])

        if not resume_text.strip():
            return jsonify({'error': 'Resume text is empty or could not be extracted.'}), 400
        if not jd_text.strip():
            return jsonify({'error': 'Job description is empty or could not be extracted.'}), 400

        raw_score = compute_similarity(jd_text, resume_text)
        score_pct = score_to_percent(raw_score)
        label, color = score_label(score_pct)
        gap_data = compute_keyword_gap(jd_text, resume_text)
        suggestions = generate_improvement_suggestions(gap_data, score_pct)

        jd_cats = extract_keywords_from_text(jd_text)
        res_cats = extract_keywords_from_text(resume_text)
        all_cats = list(CATEGORY_LABELS.keys())
        radar_data = {
            'categories': [CATEGORY_LABELS[c] for c in all_cats],
            'jd': [len(jd_cats.get(c, [])) for c in all_cats],
            'resume': [len(res_cats.get(c, [])) for c in all_cats],
        }

        matched_count = gap_data['match_count']
        total_jd = gap_data['total_jd_count']
        kw_pct = round((matched_count / total_jd * 100) if total_jd > 0 else 0)
        missing_count = total_jd - matched_count
        extra_count = len(gap_data['all_resume_keywords']) - matched_count

        return jsonify({
            'score_pct': score_pct,
            'label': label,
            'color': color,
            'kw_pct': kw_pct,
            'match_count': matched_count,
            'total_jd_count': total_jd,
            'matched': gap_data['matched'],
            'missing': gap_data['missing'],
            'extra': gap_data.get('extra', {}),
            'suggestions': suggestions,
            'radar': radar_data,
            'donut': {
                'matched': max(matched_count, 0),
                'missing': max(missing_count, 0),
                'extra': max(extra_count, 0)
            }
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/recruiter', methods=['POST'])
def recruiter_analyze():
    """Rank multiple candidates against a job description."""
    try:
        jd_text = ""

        if 'jd_file' in request.files and request.files['jd_file'].filename:
            jd_text = extract_text_from_file(request.files['jd_file'])
        elif request.form.get('jd_text', '').strip():
            jd_text = extract_text_from_string(request.form['jd_text'])

        if not jd_text.strip():
            return jsonify({'error': 'Job description is required.'}), 400

        resume_files = request.files.getlist('resume_files')
        if not resume_files or all(f.filename == '' for f in resume_files):
            return jsonify({'error': 'Please upload at least one resume.'}), 400

        results = []
        for f in resume_files:
            if f.filename == '':
                continue
            text = extract_text_from_file(f)
            name = get_candidate_name(f.filename, text, '')
            raw_score = compute_similarity(jd_text, text)
            pct = score_to_percent(raw_score)
            lbl, clr = score_label(pct)
            gap = compute_keyword_gap(jd_text, text)
            suggestions = generate_improvement_suggestions(gap, pct)
            results.append({
                'name': name,
                'filename': f.filename,
                'score_pct': pct,
                'label': lbl,
                'color': clr,
                'matched': gap['matched'],
                'missing': gap['missing'],
                'match_count': gap['match_count'],
                'total_jd_count': gap['total_jd_count'],
                'suggestions': suggestions,
            })

        results.sort(key=lambda x: x['score_pct'], reverse=True)

        avg_score = round(sum(r['score_pct'] for r in results) / len(results)) if results else 0
        top_score = results[0]['score_pct'] if results else 0
        above_50 = sum(1 for r in results if r['score_pct'] >= 50)

        return jsonify({
            'results': results,
            'stats': {
                'total': len(results),
                'top_score': top_score,
                'avg_score': avg_score,
                'above_50': above_50,
            }
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/extract-text', methods=['POST'])
def extract_text():
    """Extract plain text from uploaded resume and JD files."""
    try:
        resume_text = ""
        jd_text = ""

        if 'resume_file' in request.files and request.files['resume_file'].filename:
            resume_text = extract_text_from_file(request.files['resume_file'])
        elif request.form.get('resume_text', '').strip():
            resume_text = request.form['resume_text']

        if 'jd_file' in request.files and request.files['jd_file'].filename:
            jd_text = extract_text_from_file(request.files['jd_file'])
        elif request.form.get('jd_text', '').strip():
            jd_text = request.form['jd_text']

        return jsonify({'resume_text': resume_text, 'jd_text': jd_text})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/improve-resume', methods=['POST'])
def improve_resume():
    """Use Groq API (free, fast) to generate ATS-optimized resume."""
    try:
        import urllib.request
        import urllib.error

        data = request.get_json()
        resume_text = data.get('resume_text', '').strip()
        jd_text     = data.get('jd_text', '').strip()
        missing_keywords = data.get('missing_keywords', [])
        score_pct   = data.get('score_pct', 0)

        if not resume_text:
            return jsonify({'error': 'Resume text is required.'}), 400
        if not jd_text:
            return jsonify({'error': 'Job description is required.'}), 400

        groq_key = os.environ.get('GROQ_API_KEY', '').strip()
        if not groq_key:
            return jsonify({'error': 'GROQ_API_KEY not set in .env file. Get free key from console.groq.com'}), 400
        if not groq_key.startswith('gsk_'):
            return jsonify({'error': 'Invalid GROQ_API_KEY — should start with gsk_. Re-copy it from console.groq.com'}), 400

        missing_str = ', '.join(missing_keywords) if missing_keywords else 'None identified'

        prompt = f"""You are an expert ATS resume writer. Rewrite and improve the resume below to be fully ATS-optimized for the given job description.

ORIGINAL RESUME:
{resume_text[:2500]}

JOB DESCRIPTION:
{jd_text[:1200]}

CURRENT ATS SCORE: {score_pct}%
MISSING KEYWORDS TO ADD: {missing_str}

INSTRUCTIONS:
- Keep all facts accurate, do NOT fabricate anything
- Rewrite bullet points with strong action verbs and measurable achievements
- Naturally add missing keywords only where they genuinely apply
- Optimize the Professional Summary for this specific job
- Use clear section headers: SUMMARY, EXPERIENCE, EDUCATION, SKILLS, PROJECTS, CERTIFICATIONS
- Return ONLY the improved resume text, nothing else"""

        MODELS = [
            "llama-3.1-8b-instant",
            "llama3-8b-8192",
            "mixtral-8x7b-32768",
            "gemma2-9b-it",
        ]

        improved_text = None
        last_error = None

        # --- Try groq Python SDK first (handles auth/TLS properly) ---
        try:
            from groq import Groq
            client = Groq(api_key=groq_key)
            for model in MODELS:
                try:
                    chat = client.chat.completions.create(
                        model=model,
                        messages=[
                            {"role": "system", "content": "You are an expert ATS resume writer. Return only the improved resume text."},
                            {"role": "user", "content": prompt}
                        ],
                        max_tokens=2000,
                        temperature=0.4,
                    )
                    improved_text = chat.choices[0].message.content.strip()
                    break
                except Exception as e:
                    last_error = str(e)
                    continue
        except ImportError:
            last_error = "groq SDK not installed"

        # --- Fallback: raw urllib with browser headers ---
        if not improved_text:
            for model in MODELS:
                payload = json.dumps({
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "You are an expert ATS resume writer. Return only the improved resume text."},
                        {"role": "user", "content": prompt}
                    ],
                    "max_tokens": 2000,
                    "temperature": 0.4
                }).encode('utf-8')

                req_obj = urllib.request.Request(
                    "https://api.groq.com/openai/v1/chat/completions",
                    data=payload,
                    headers={
                        "Authorization": f"Bearer {groq_key}",
                        "Content-Type": "application/json",
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
                        "Origin": "https://console.groq.com",
                        "Referer": "https://console.groq.com/",
                    },
                    method="POST"
                )
                try:
                    with urllib.request.urlopen(req_obj, timeout=60) as resp:
                        result = json.loads(resp.read().decode('utf-8'))
                    improved_text = result['choices'][0]['message']['content'].strip()
                    break
                except urllib.error.HTTPError as e:
                    body = e.read().decode('utf-8')
                    if e.code == 401:
                        return jsonify({'error': 'Groq API key is invalid or expired. Re-copy from console.groq.com → API Keys'}), 500
                    if e.code == 429:
                        return jsonify({'error': 'Groq rate limit hit. Wait a moment and try again.'}), 500
                    last_error = f'HTTP {e.code}: {body[:200]}'
                    continue
                except Exception as e:
                    last_error = str(e)
                    continue

        if not improved_text:
            return jsonify({'error': f'All Groq models failed. Last error: {last_error}'}), 500

        return jsonify({'improved_resume': improved_text})

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/export-csv', methods=['POST'])
def export_csv():
    """Export recruiter results as CSV."""
    try:
        data = request.get_json()
        results = data.get('results', [])
        df = build_recruiter_dataframe(results)
        csv_bytes = dataframe_to_csv_bytes(df)
        filename = get_export_filename()
        return send_file(
            io.BytesIO(csv_bytes),
            mimetype='text/csv',
            as_attachment=True,
            download_name=filename
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500



@app.route('/api/test-groq', methods=['GET'])
def test_groq():
    """Test Groq API key and list working models."""
    import urllib.request, urllib.error
    groq_key = os.environ.get('GROQ_API_KEY', '').strip()
    if not groq_key:
        return jsonify({'error': 'GROQ_API_KEY not set in .env'}), 400

    # First: check available models
    try:
        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/models",
            headers={
                "Authorization": f"Bearer {groq_key}",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
                "Origin": "https://console.groq.com",
                "Referer": "https://console.groq.com/",
            },
            method="GET"
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            models_data = json.loads(resp.read().decode('utf-8'))
            model_ids = [m['id'] for m in models_data.get('data', [])]
            return jsonify({'status': 'key_valid', 'available_models': model_ids})
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8')
        return jsonify({'error': f'HTTP {e.code}', 'body': body}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5000)