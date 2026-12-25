# Practice Before It's Real

**Practice real-life skills by chatting with an AI character, then get scored on what you did right and what you missed.**

**[Try the live demo](https://practice-before-its-real.vercel.app)** (no sign-up) · **[Watch the 2-minute video](https://youtu.be/phM4mePkv_k)**

Built for [Forge Hacks 2026](https://forgehacks-december-2026.devpost.com) · Track: AI + Education

![Home page with the twelve characters](docs/home.png)

## The problem
People learn about scams, negotiation and tough conversations by reading tips, but the first real practice happens when the stakes are real. Reading "never share your OTP" is not the same as saying no to a convincing fake bank agent.

## How it works
1. Pick a domain, a skill and a level.
2. Read the mission and the playbook.
3. Chat with the AI character (e.g. "Rina from the bank" who wants your OTP). They change tactics and don't give up at the first no.
4. Get a result: win/lose, score out of 100, techniques used vs missed, the key moments of your chat, and better lines you could have sent.

You can play in English or Indonesian.

![Chat with Rina, with the playbook on the right](docs/chat.png)

### Playable today
| Skill | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Scam Defense | The 'Bank' Calls | Your Package Is Stuck | The Dream Job Offer |
| Negotiation | Selling Your Laptop | The Freelance Quote | Asking for a Raise |
| AI & Deepfake Verification | The Viral Voice Note | The Cloned Voice Call | The Deepfake Video Pitch |
| Boundary Setting | Borrowing Money Again | Last-Minute Weekend Work | The Family Dinner Interrogation |

The other skills in the app are marked as coming soon.

## Tech stack
| Part | Tech |
|---|---|
| Frontend | Next.js (App Router) + Tailwind CSS |
| Backend | FastAPI (Python), stateless, no database |
| AI | Google Gemini Flash (default) or Groq, behind one wrapper (`backend/llm.py`). A busy model is retried, then a second Gemini model, then Groq if a key is set |
| Content | Plain JSON in `content/` (scenarios, playbooks) |

```
skillquest/
├── content/     # game content (JSON). See content/README.md for the schema
├── backend/     # FastAPI: main.py (routes), llm.py, prompts.py, scoring.py, content.py
├── frontend/    # Next.js: app/ (screens), components/, lib/api.ts
└── AI_AGENTS_LOG.md
```

### API
| Method | Path | What |
|---|---|---|
| GET | `/api/categories` | category cards |
| GET | `/api/categories/{id}/scenarios` | level cards |
| GET | `/api/scenarios/{id}` | mission, character, checklist, playbook (no hidden fields) |
| POST | `/api/chat` | `{scenario_id, history, message}` → `{reply, meter, checklist_hit, status}` |
| POST | `/api/evaluate` | `{scenario_id, history}` → `{result, score, summary, used, missed, key_moments, item_feedback, tips, debrief, ...}` |

Interactive docs at `http://localhost:8000/docs` when the backend runs.

### Scoring
The AI never picks the number.

1. **Hard rules (no AI):** regexes in the scenario (`lose_patterns`) catch instant losses, e.g. typing any 6-digit code to the fake bank agent.
2. **LLM judge:** checks the transcript against the scenario checklist and returns strict JSON (temperature 0). It must quote the player's exact words for every technique.
3. **Quote check in Python:** a quote that is not really in the player's messages is dropped.
4. **Score in Python:** sum of the points of the techniques that pass (capped at 30 on a loss).

![Architecture: frontend, backend, Gemini and the JSON content](docs/architecture.png)

### Tests
```bash
cd backend
pip install -r requirements-dev.txt
pytest                             # 83 tests, no API key needed
python scripts/manual_eval.py      # scripted good, average and bad players against the real model (needs a key)
```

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

## Deploy
Frontend and backend run as one [Vercel](https://vercel.com/docs/services) project, set up in `vercel.json`: `/api/*` goes to FastAPI, everything else to Next.js. Import the repo with the root directory left at the repo root, set `GEMINI_API_KEY` (and `LLM_PROVIDER=gemini`), and deploy. Every push to `main` redeploys both.

## Adding content
Every scenario is one JSON file. Copy `content/scenarios/scam-defense/fake-bank-otp.json`, change the fields, and it shows up in the app. Full field guide: [content/README.md](content/README.md).

## Built with multiple AI agents
We split the work between three AI coding agents with a shared JSON contract as the handoff: **Claude Code** (repo, backend, app skeleton, visual redesign, code review), **Google Antigravity** (UI, playbooks, scenarios, avatars, richer results) and **OpenCode** (prompt tuning, quote checking, tests against real Gemini). See [AI_AGENTS_LOG.md](AI_AGENTS_LOG.md).

## Team
- Krisna Putra ([@KrisnaPutraaa](https://github.com/KrisnaPutraaa)): backend + AI + UI
- Bipin Jaiswal ([@Bipin-Jaiss00](https://github.com/Bipin-Jaiss00)): UI + content + testing + AI

## Credits
Playbook concepts are summarized in our own words from the sources listed in each `content/playbooks/*.json` file.
