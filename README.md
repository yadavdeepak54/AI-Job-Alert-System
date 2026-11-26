# AI Job Alert & Personalized Recommendation Agent

Production-grade intelligent system that automatically collects job postings from public developer APIs and RSS feeds, parses candidate profiles and PDF resumes, computes hybrid semantic relevance scores using Sentence-Transformers, and dispatches daily Top 5 job recommendations to Telegram.

---

## 🌟 Key Features

1. **Multi-Source Job Aggregator**:
   - Fetches live jobs from public APIs (RemoteOK, Arbeitnow) and RSS feeds.
   - Built-in `SampleJobAdapter` ensures immediate zero-configuration out-of-the-box operation.
   - Automated deduplication using normalized SHA-256 signatures (`dedup_hash`).

2. **Hybrid AI Job Matching**:
   - **Semantic Similarity (50%)**: Local `sentence-transformers/all-MiniLM-L6-v2` embeddings (with resilient token-vector fallback).
   - **Skill Overlap (30%)**: Bidirectional skill taxonomy matching between candidate and job requirements.
   - **Role Alignment (10%)**: Fuzzy and exact token role matching.
   - **Location Compatibility (10%)**: Remote-preference scoring and geographic matching.
   - Generates transparent, human-readable explanations for every recommendation.

3. **Candidate Resume & Profile Analysis**:
   - Upload PDF resumes; extracts text and maps skills automatically.
   - Manual profile editor for target roles, salary, experience, and remote preferences.

4. **Telegram Bot Dispatcher**:
   - Commands: `/start`, `/top5`, `/profile`, `/jobs`, `/preferences`, `/help`, `/connect <code>`.
   - 6-digit sync code or direct Chat ID linkage.
   - Top 5 daily recommendation push with match badges and direct apply links.

5. **Automated Background Scheduler**:
   - APScheduler daily pipeline: Fetch -> Rank -> Deduplicate -> Dispatch Top 5 alerts.

6. **Full-Featured React + TypeScript Dashboard**:
   - Dark/Light mode theme toggle.
   - Job search, filters, application tracking board (Saved, Applied, Shortlisted, Dismissed).
   - Interactive match score breakdowns and demand analytics.

---

## 📂 Project Architecture

```
AI Job Alert System/
├── backend/
│   ├── app/
│   │   ├── ai/            # Sentence Transformers & hybrid scoring
│   │   ├── api/           # REST endpoints (auth, jobs, profile, telegram, analytics)
│   │   ├── bot/           # Telegram bot commands & notifications
│   │   ├── database/      # SQLAlchemy session & SQLite/MySQL engine
│   │   ├── models/        # Normalized DB models (User, Job, Match, Application, etc.)
│   │   ├── scheduler/     # APScheduler daily automation
│   │   ├── schemas/       # Pydantic schemas
│   │   ├── services/      # Job collection adapters & manager
│   │   ├── utils/         # PDF parser, security (JWT, Bcrypt), config
│   │   └── main.py        # FastAPI entrypoint
│   ├── sample_data/       # Realistic job postings seed
│   ├── tests/             # Backend matching and parser tests
│   ├── requirements.txt
│   ├── .env.example
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/    # Sidebar, JobCard, JobDetailModal
│   │   ├── pages/         # Dashboard, Top5, Browse, Profile, Resume, Apps, Telegram
│   │   ├── services/      # Typed API client
│   │   ├── types/         # TypeScript interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
└── README.md
```

---

## 🚀 Quickstart Guide

### 1. Backend Setup

```bash
cd backend

# Create virtual environment (optional but recommended)
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI development server
uvicorn app.main:app --reload --port 8000
```
- API Swagger Documentation: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/`

### 2. Frontend Setup

```bash
cd frontend

# Install packages
npm install

# Start Vite dev server
npm run dev
```
- Web Application: `http://localhost:3000`

---

## 🤖 Connecting Your Telegram Bot

1. Open Telegram and search for `@BotFather`.
2. Send `/newbot`, name your bot, and copy the `TELEGRAM_BOT_TOKEN`.
3. Add the token to `backend/.env`:
   ```env
   TELEGRAM_BOT_TOKEN="your_token_here"
   ```
4. Start the bot on Telegram and run `/start`.
5. On the Web Dashboard, go to **Telegram Settings** and copy your 6-digit sync code:
   ```
   /connect <YOUR_6_DIGIT_CODE>
   ```
6. The bot is now linked and will send daily Top 5 job alerts! Use `/top5` for instant recommendations.

---

## 🧪 Running Tests

```bash
cd backend
pytest tests/
```
