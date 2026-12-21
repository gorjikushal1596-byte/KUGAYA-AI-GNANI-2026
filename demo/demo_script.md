# KUGAYA AI — `< 3:00` Browser Demo Script

> **Target Runtime:** `155–165 seconds` (hard ceiling `< 180s`)  
> **Routes:** `/` → `/voice` → `/tutor` → `/saved` → `/profile`

| Timestamp | Segment | Action & Talking Point |
| :--- | :--- | :--- |
| **0:00–0:20** | **Hook** | Open `/` (Home Dashboard). State the problem: millions of Indian engineering students think in their mother tongue but study exclusively in English. Introduce **KUGAYA**, a voice-first multilingual STEM tutor. |
| **0:20–1:25** | **Core Flow (Voice + 5-Card Breakdown)** | Switch to `/voice` showing the floating 3D Neural Orb and cosmic silk ribbons. Trigger a voice or text query (e.g., *"Explain Recursion in Tenglish"*). Show the **5-card breakdown**: Simple Vernacular Explanation, Indian Analogy (Dabba tiffin set), English Technical Vocabulary, Exam-Ready Academic Answer, and Comprehension Check. |
| **1:25–2:10** | **Standout Features & Edge Cases** | Click **Listen** on Card 1 and Card 2 via `NeonAudioPlayer`. Demonstrate independent card playback, Pause/Resume/Stop controls, and how starting Card 2 automatically pauses Card 1 (`audioCoordinator`). Briefly point out the **Hybrid RAG syllabus citation** badge and open `/saved` to show bookmark persistence. |
| **2:10–2:40** | **Architecture & Wrap-Up** | Show `/profile` (speed settings & analytics) and briefly summarize the decoupled stack: React 19 + Vite on Vercel, FastAPI + SQLite on Render, Gnani AI Prisma STT & Timbre TTS, Baseten Meta Muse Spark Open, and 42/42 passing backend tests. |
