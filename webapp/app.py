import os
import sys
import json
import warnings
import csv
from datetime import datetime

warnings.filterwarnings('ignore')

# Ensure the parent project is importable
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from flask import Flask, request, jsonify, render_template, send_file
import pandas as pd

app = Flask(__name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
ALLOWED_EXTENSIONS = {'pdf', 'docx'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB limit

# In-memory store for parsed results (session-based)
parsed_results = []


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/parse', methods=['POST'])
def parse_resume():
    """Parse one or more uploaded resume files."""
    from pyresparser import ResumeParser

    if 'files' not in request.files:
        return jsonify({'error': 'No files provided'}), 400

    files = request.files.getlist('files')
    results = []

    for file in files:
        if file.filename == '':
            continue
        if not allowed_file(file.filename):
            results.append({'filename': file.filename, 'error': 'Unsupported file type'})
            continue

        filepath = os.path.join(app.config['UPLOAD_FOLDER'], file.filename)
        file.save(filepath)

        try:
            data = ResumeParser(filepath).get_extracted_data()
            data['filename'] = file.filename
            data['parsed_at'] = datetime.now().strftime('%d %b %Y, %H:%M')

            # Clean up lists for JSON serialization
            for key in ['skills', 'designation', 'college_name', 'company_names', 'degree']:
                if isinstance(data.get(key), list):
                    data[key] = data[key]
                elif data.get(key) is None:
                    data[key] = []

            results.append(data)
            parsed_results.append(data)
        except Exception as e:
            results.append({'filename': file.filename, 'error': str(e)})

    return jsonify({'results': results})


@app.route('/api/rank', methods=['POST'])
def rank_candidates():
    """Rank parsed candidates against a job description."""
    import re
    import spacy
    from pyresparser.utils import extract_skills

    body = request.get_json()
    job_desc = body.get('job_description', '')
    candidates = body.get('candidates', [])

    if not job_desc or not candidates:
        return jsonify({'error': 'Missing job description or candidates'}), 400

    try:
        nlp = spacy.load('en_core_web_sm')
        doc = nlp(job_desc)

        # Pass 1: spaCy skill extraction from skills.csv
        spacy_skills = set([s.lower() for s in extract_skills(doc, doc.noun_chunks)])

        # Pass 2: raw keyword extraction — every meaningful word/phrase in the job text
        stop_words = {'the','a','an','and','or','in','of','for','to','with',
                      'is','are','we','you','our','will','be','as','on','at',
                      'by','this','that','have','has','from','your','their'}
        raw_words = set()
        for word in re.split(r'[\s,;./()]+', job_desc.lower()):
            word = word.strip()
            if len(word) >= 2 and word not in stop_words:
                raw_words.add(word)

        # Combined job keywords (union of both passes)
        all_job_keywords = spacy_skills | raw_words
        keyword_count = len(all_job_keywords) or 1

        ranked = []
        for c in candidates:
            raw = c.get('skills', [])
            if isinstance(raw, list):
                cand_skills = set([s.lower() for s in raw])
            else:
                cand_skills = set([s.strip().lower() for s in str(raw).split(',')])

            # Also include designation words in candidate's "profile"
            for d in (c.get('designation') or []):
                for w in re.split(r'[\s,]+', d.lower()):
                    if w.strip(): cand_skills.add(w.strip())

            # Match against combined keywords
            common = all_job_keywords.intersection(cand_skills)
            score = round((len(common) / keyword_count) * 100, 1)

            # Label matched skills (prefer spaCy skills for display)
            display_matched = list(spacy_skills.intersection(cand_skills)) or list(common)[:8]

            ranked.append({**c, 'score': score, 'matched_skills': display_matched})

        ranked.sort(key=lambda x: x['score'], reverse=True)
        return jsonify({'ranked': ranked, 'job_skills': list(spacy_skills or raw_words)})

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/export', methods=['POST'])
def export_csv():
    """Export parsed results to CSV."""
    body = request.get_json()
    candidates = body.get('candidates', [])

    if not candidates:
        return jsonify({'error': 'No data to export'}), 400

    fields = ['filename', 'name', 'email', 'mobile_number', 'skills',
              'designation', 'college_name', 'company_names',
              'total_experience', 'no_of_pages', 'parsed_at']

    export_path = os.path.join(UPLOAD_FOLDER,
                               f"parsed-resumes-{datetime.now().strftime('%d-%m-%Y_%H%M%S')}.csv")

    rows = []
    for c in candidates:
        row = {}
        for f in fields:
            val = c.get(f, '')
            if isinstance(val, list):
                val = ', '.join(str(v) for v in val)
            row[f] = val if val else ''
        rows.append(row)

    df = pd.DataFrame(rows, columns=fields)
    df.to_csv(export_path, index=False)

    return send_file(export_path, as_attachment=True,
                     download_name=os.path.basename(export_path))


@app.route('/api/clear', methods=['POST'])
def clear_results():
    parsed_results.clear()
    return jsonify({'status': 'cleared'})


if __name__ == '__main__':
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    print("\n" + "="*55)
    print("  pyresparser Web UI")
    print("  Running at: http://localhost:5000")
    print("="*55 + "\n")
    app.run(debug=False, port=5000)
