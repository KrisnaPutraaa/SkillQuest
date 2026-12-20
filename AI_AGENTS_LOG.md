# AI Agents Log

How we used multiple AI coding agents to build SkillQuest. Add a row after any meaningful agent session (Forge Hacks bonus prize: best use of multiple AI coding agents).

**Agents**
- **Claude Code** (Krisna): repo setup, FastAPI backend, LLM wrapper, prompts, scoring, frontend skeleton and data wiring.
- **Google Antigravity** (Eren): UI look and feel (colors, cards, chat bubbles, result screen).
- **OpenCode** (Krisna): prompt tuning, quote-validated checklist scoring, meter math, backend tests.
- **LLM content drafting**: first drafts of scenarios and playbooks, reviewed and edited by a human.

**Handoff contract:** the JSON shapes in `content/` and the API types in `frontend/lib/api.ts`. Each agent works on its side of that contract.

| Date | Who | Agent | Task | What it produced | What we fixed by hand |
|---|---|---|---|---|---|
| 21 Dec | Krisna | Claude Code | Repo + full skeleton from the plan doc | `backend/` (5 endpoints, `llm.py` with Gemini/Groq/mock, prompts, scoring), `frontend/` (4 screens, components, `lib/api.ts`), `content/` schema + "fake bank OTP" scenario, README | |
| 21 Dec | Krisna | Claude Code | Draft 2 more Scam Defense scenarios | `fake-courier-apk.json`, `fake-job-offer.json` (levels 2 and 3) | |
| 21 Dec | Krisna | Claude Code | First real Gemini test on laptop | switched default to gemini-flash-lite-latest (~2s vs ~12s), retry on 429/503 in `llm.py` | |
| 21 Dec | Krisna | OpenCode | Task 1: tune character prompt, validate checklist quotes, compute meter in Python | `prompts.py` rewritten (natural chat, same language, quote-backed checklist hits, stricter judge), `scoring.py` (`normalize`, `validate_hits`, `compute_meter`), `/api/chat` temp 0.4 + hard-rule lose first, `/api/evaluate` shares validated checklist, `backend/tests/` (18 pytest tests) | |
| 21 Dec | Krisna | OpenCode | Task 1: judge testing with real Gemini (perfect/average/fail scripts, 3 scenarios) | `backend/scripts/manual_eval.py`; fixed meter drops (`known_hits` kept in `/api/chat` + frontend), stricter prompt wording, retry once on non-JSON replies; 22 pytest tests | |
