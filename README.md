# Practice Before It's Real

**Practice real-life skills by chatting with an AI character, then get scored on what you did right and what you missed.**

Built for [Forge Hacks 2026](https://forgehacks-december-2026.devpost.com) · Tracks: AI + Education, AI + Cybersecurity

> 🚧 Work in progress (build week 21–27 Dec 2026). Screenshots, demo video and live URL coming soon.

## The problem
People learn about scams, negotiation and tough conversations by reading tips, but the first real practice happens when the stakes are real. Reading "never share your OTP" is not the same as saying no to a convincing fake bank agent.

## How it works
1. Pick a category (Scam Defense, Negotiation, more coming).
2. Pick a level and read the mission + playbook.
3. Chat with the AI character (e.g. "Rina from the bank" who wants your OTP).
4. Get a result: win/lose, score out of 100, techniques used vs missed, tips, and what was really going on.

## Tech stack
| Part | Tech |
|---|---|
| Frontend | Next.js (App Router) + Tailwind CSS |
| Backend | FastAPI (Python), stateless, no database |
| AI | Google Gemini Flash (default) or Groq, behind one wrapper (`backend/llm.py`) |
| Content | Plain JSON in `content/` (scenarios, playbooks) |

```
skillquest/
├── content/     # game content (JSON). See content/README.md for the schema
├── backend/     # FastAPI: main.py (routes), llm.py, prompts.py, scoring.py, content.py
├── frontend/    # Next.js: app/ (4 screens), components/, lib/api.ts
└── AI_AGENTS_LOG.md
```

### API
| Method | Path | What |
|---|---|---|
| GET | `/api/categories` | category cards |
| GET | `/api/categories/{id}/scenarios` | level cards |
| GET | `/api/scenarios/{id}` | mission, character, checklist, playbook (no hidden fields) |
| POST | `/api/chat` | `{scenario_id, history, message}` → `{reply, meter, checklist_hit, status}` |
| POST | `/api/evaluate` | `{scenario_id, history}` → `{result, score, used, missed, red_flags_spotted, tips, debrief}` |

Interactive docs at `http://localhost:8000/docs` when the backend runs.

### Scoring
1. **Hard rules (no AI):** regexes in the scenario (`lose_patterns`) catch instant losses, e.g. typing any 6-digit code to the fake bank agent.
2. **LLM judge:** checks the transcript against the scenario checklist and returns strict JSON (temperature 0).
3. **Score in Python:** sum of the points of the checklist items used (capped at 30 on a loss), so the number is consistent.

## Run it locally

**Backend** (Python 3.11+)
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # then paste your GEMINI_API_KEY (or set LLM_PROVIDER=mock)
uvicorn main:app --reload --port 8000
```
No API key yet? Set `LLM_PROVIDER=mock` in `.env` to get canned replies, enough to build the UI.

**Frontend** (Node 20+)
```bash
cd frontend
npm install
cp .env.example .env.local       # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev                      # http://localhost:3000
```

**Windows shortcut:** after the first setup, double-click `start.bat` in the repo root. It starts both servers and opens the browser.

## Adding content
Every scenario is one JSON file. Copy `content/scenarios/scam-defense/fake-bank-otp.json`, change the fields, and it shows up in the app. Full field guide: [content/README.md](content/README.md).

## Built with multiple AI agents
We split the work between two AI coding agents with a shared JSON contract as the handoff: **Claude Code** (backend, AI prompts, scoring, app skeleton) and **Google Antigravity** (UI look and feel). See [AI_AGENTS_LOG.md](AI_AGENTS_LOG.md).

## Team
- Krisna Putra ([@KrisnaPutraaa](https://github.com/KrisnaPutraaa)): backend + AI + UI
- Bipin Jaiswal ([@Bipin-Jaiss00](https://github.com/Bipin-Jaiss00)): UI + content + testing + AI

## Credits
Playbook concepts are summarized in our own words from the sources listed in each `content/playbooks/*.json` file.
