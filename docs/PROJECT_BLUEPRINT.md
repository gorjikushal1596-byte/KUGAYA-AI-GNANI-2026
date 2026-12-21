# KUGAYA AI — Project Blueprint (Personal Project Mode)

> **Repository:** `https://github.com/gorjikushal1596-byte/Kugaya.git`  
> **Drive Folder:** `Projects/2026-12_KUGAYA_AI/03_Architecture_And_Specs/`  
> **Mode:** Personal Project Mode (Gmail sync & Calendar milestones skipped)

---

## 1. Problem Framing & Solution
**Problem:** Indian STEM students transitioning from vernacular schooling to English-medium engineering colleges face high cognitive friction, hesitation to ask doubts, and reliance on rote memorization.

**Solution:** KUGAYA delivers a **voice-first, code-mixed 5-card pedagogical breakdown** grounded in university syllabi via Hybrid RAG, powered by Baseten Meta Muse Spark Open and Gnani AI Prisma STT / Timbre TTS.

---

## 2. Standout Features → User Value Mapping
| # | Feature | User Value / Project Goal | Key Implementation |
| :--- | :--- | :--- | :--- |
| 1 | **5-Card Pedagogical Engine** | Converts raw doubts into intuition + analogies + English terms + exam answers + self-check | `backend/app/services/prompts.py`, `reasoning_service.py`, `baseten_service.py` |
| 2 | **Voice-First Indic Loop** | Lets students speak and listen in 12 Indian languages with low friction | `backend/app/services/speech_service.py` (Gnani Prisma v2.5 STT & Timbre v2.5 TTS) |
| 3 | **Per-Card Audio Controls** | Prevents overlapping audio; enables pause, resume, stop, speed control & in-memory caching | `frontend/src/components/NeonAudioPlayer.tsx`, `frontend/src/utils/audioCoordinator.ts` |
| 4 | **Hybrid Curriculum RAG** | Grounds answers in AICTE/JNTU/Anna Univ/VTU syllabi with chapter/page citations | `backend/app/services/rag_service.py` (Dense Vector + BM25Okapi + RRF) |
| 5 | **Persistent Learning Workspace** | Multi-turn history, saved lessons notebook, streak/profile settings | `backend/app/models.py`, `conversation_service.py`, SQLite `/data/kugaya.db` |

---

## 3. System Architecture
```
Frontend (React 19 + Vite + TS + Tailwind on Vercel)
  └── NeuralOrb • NeonAudioPlayer • ExplanationStream • 8 App Screens
         │ REST / JSON / Multipart Audio
         ▼
Backend (FastAPI + Async SQLAlchemy 2.0 on Render)
  ├── Baseten Cloud (meta-models/muse-spark-open) ── 5-Card Reasoning
  ├── Gnani AI Prisma v2.5 STT ── 12 Indian Languages ASR
  ├── Gnani AI Timbre v2.5 TTS ── Natural Indic Voice Synthesis
  ├── Hybrid RAG (Dense + BM25Okapi + RRF) ── Syllabus Grounding
  └── SQLite (aiosqlite, /data/kugaya.db) / PostgreSQL (asyncpg)
```

---

## 4. Repository Structure
```
KUGAYA AI/
├── .antigravityrules
├── Dockerfile
├── render.yaml
├── README.md
├── PROJECT_STATUS.md
├── Solution_Pitch.md / Solution_Pitch.pdf
├── docs/
│   ├── PLAIN_LANGUAGE_BRIEF.md
│   └── PROJECT_BLUEPRINT.md
├── demo/
│   └── demo_script.md
├── backend/
│   ├── app/ (api.py, config.py, database.py, main.py, models.py, schemas.py)
│   │   └── services/ (ai_reasoning_service.py, baseten_service.py, conversation_service.py, prompts.py, rag_service.py, reasoning_service.py, speech_service.py)
│   └── tests/ (42 automated tests)
└── frontend/
    ├── src/ (components/, contexts/, hooks/, layouts/, pages/, services/, types/, utils/)
    └── vercel.json
```

---

## 5. Mind Map A — End-to-End Runtime Workflow
```mermaid
flowchart LR
  U["Student (Voice or Text)"] --> F["React 19 UI (VoiceScreen / TutorScreen)"]
  F -->|Multipart Audio| STT["Gnani Prisma v2.5 STT"]
  STT --> R["FastAPI reasoning_service"]
  F -->|Text Query| R
  R --> RAG["Hybrid RAG (Dense + BM25 RRF)"]
  RAG --> LLM["Baseten Meta Muse Spark Open"]
  LLM --> C["5-Card Pedagogical Breakdown"]
  C --> DB["SQLite /data/kugaya.db"]
  C --> F
  F -->|Listen on Card| TTS["Gnani Timbre v2.5 TTS"]
  TTS --> P["NeonAudioPlayer (Audio Coordinator)"]
```

## 6. Mind Map B — Codebase & Config Hierarchy
```mermaid
flowchart TD
  ROOT["KUGAYA AI Repo"] --> BE["backend/"]
  ROOT --> FE["frontend/"]
  ROOT --> DOCS["docs/ + demo/"]
  ROOT --> CFG[".antigravityrules + render.yaml + Dockerfile"]
  BE --> API["app/api.py & main.py"]
  BE --> SVC["app/services/ (LLM, STT/TTS, RAG, DB)"]
  BE --> TST["tests/ (42 tests)"]
  FE --> PG["src/pages/ (8 screens)"]
  FE --> CMP["src/components/ (NeuralOrb, NeonAudioPlayer, ExplanationStream)"]
  FE --> UTL["src/hooks/, utils/audioCoordinator.ts, services/api.ts"]
```

---

## 7. NotebookLM One-Paste Prompts
Create an isolated NotebookLM notebook named **`KUGAYA AI — Research & Brief`** and upload:
- `docs/PLAIN_LANGUAGE_BRIEF.md`
- `docs/PROJECT_BLUEPRINT.md`
- `Solution_Pitch.md`
- `README.md`

### (a) Plain-Language Research & Q&A Mastery
> Explain KUGAYA AI to me like I'm presenting it to a technical mentor who has never seen it before. Walk through the real student problem, the 5-card pedagogical breakdown, how Gnani AI Prisma/Timbre and Baseten Muse Spark Open work together, and the 5 toughest questions someone might ask me about latency, hallucination/RAG grounding, and mobile audio handling—with crisp, confident answers.

### (b) Slide Deck Outline
> Create an 8-slide presentation outline for KUGAYA AI covering: (1) Title & Hook, (2) The Vernacular STEM Gap in India, (3) Target Learners, (4) The 5-Card Pedagogical Solution, (5) Live Voice-First Architecture (Gnani AI + Baseten + Hybrid RAG), (6) Key Engineering Wins & Latency Telemetry, (7) Product Walkthrough Screens, and (8) Roadmap & Impact. Keep every slide visual and scannable with < 25 words per bullet.

### (c) Video Overview Brief
> Generate a conversational 2-to-3-minute audio/video overview explaining why KUGAYA AI matters for Indian engineering students, highlighting a concrete example (like explaining recursion using a dabba tiffin set in Tenglish/Hinglish), how voice-first individual card playback works, and how Hybrid RAG keeps answers exam-ready and syllabus-grounded.
