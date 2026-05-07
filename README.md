# 🧠 Smart Resume Parser

> AI-powered resume parser built with Flask, spaCy & NLTK — extracts skills, experience & job roles, and ranks candidates against job descriptions.

![Python](https://img.shields.io/badge/Python-3.11-blue?style=flat-square&logo=python)
![Flask](https://img.shields.io/badge/Flask-3.x-black?style=flat-square&logo=flask)
![spaCy](https://img.shields.io/badge/spaCy-3.x-09A3D5?style=flat-square)
![License](https://img.shields.io/badge/License-GPL--3.0-green?style=flat-square)

---

## ✨ Features

- 📄 **Parse Resumes** — Upload PDF or DOCX files and extract structured data instantly
- 🛠️ **Skill Extraction** — Matches skills against a curated skills database using NLP
- 👤 **Entity Extraction** — Name, email, phone, college, degree, designation, company names
- ⏱️ **Experience Calculation** — Automatically calculates total months of experience
- 🏆 **Candidate Ranking** — Rank multiple candidates against a job description by skill match %
- ⬇️ **CSV Export** — Download all parsed results as a structured CSV file
- 🌙 **Modern Web UI** — Dark glassmorphism design with drag & drop file upload

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/SakthiV4/smart-resume-parser.git
cd smart-resume-parser
```

### 2. Install dependencies

```bash
pip install pyresparser spacy nltk pdfminer.six docx2txt flask pandas
```

### 3. Download NLP models

```bash
# spaCy English model
python -m spacy download en_core_web_sm

# NLTK data
python -c "
import nltk
nltk.download('punkt')
nltk.download('stopwords')
nltk.download('wordnet')
nltk.download('averaged_perceptron_tagger')
nltk.download('maxent_ne_chunker')
nltk.download('words')
nltk.download('punkt_tab')
nltk.download('averaged_perceptron_tagger_eng')
nltk.download('maxent_ne_chunker_tab')
"
```

### 4. Run the web app

```bash
python webapp/app.py
```

### 5. Open in browser

```
http://localhost:5000
```

---

## 📁 Project Structure

```
smart-resume-parser/
│
├── pyresparser/              # Core NLP parser (spaCy 3.x compatible)
│   ├── resume_parser.py      # Main ResumeParser class
│   ├── utils.py              # NLP utility functions + fallback extractors
│   ├── skills.csv            # Skills database
│   └── constants.py          # Regex patterns & constants
│
├── webapp/                   # Flask web application
│   ├── app.py                # Flask backend (parse, rank, export APIs)
│   ├── templates/
│   │   └── index.html        # Main UI page
│   ├── static/
│   │   ├── css/style.css     # Dark glassmorphism design
│   │   └── js/app.js         # Frontend logic (drag-drop, cards, ranking)
│   └── uploads/              # Uploaded resume storage
│
├── requirements.txt          # Python dependencies
└── README.md
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/parse` | Upload and parse resume files |
| `POST` | `/api/rank` | Rank candidates against a job description |
| `POST` | `/api/export` | Export parsed results as CSV |
| `POST` | `/api/clear` | Clear all parsed results |

---

## 📊 Extracted Fields

| Field | Description |
|-------|-------------|
| `name` | Candidate full name |
| `email` | Email address |
| `mobile_number` | Phone number |
| `skills` | List of matched skills |
| `designation` | Job titles / roles |
| `company_names` | Companies worked at |
| `college_name` | Educational institution |
| `degree` | Degree obtained |
| `total_experience` | Total experience in months |
| `no_of_pages` | Number of resume pages |

---

## 🧩 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python, Flask |
| NLP | spaCy 3.x, NLTK |
| PDF Parsing | pdfminer.six |
| DOCX Parsing | docx2txt |
| Data | pandas |
| Frontend | HTML, CSS, Vanilla JS |

---

## ⚙️ Usage via Python (without web UI)

```python
from pyresparser import ResumeParser

data = ResumeParser('path/to/resume.pdf').get_extracted_data()
print(data)
```

---

## 📝 License

This project is licensed under the **GPL-3.0 License** — see the [LICENSE](LICENSE) file for details.

---

## 🙌 Acknowledgements

- Original [pyresparser](https://github.com/OmkarPathak/pyresparser) by Omkar Pathak
- [spaCy](https://spacy.io/) for NLP
- [NLTK](https://www.nltk.org/) for text processing

---

<p align="center">Made with ❤️ by <a href="https://github.com/SakthiV4">SakthiV4</a></p>
