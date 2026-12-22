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
| 21 Dec | Eren | Google Antigravity | Local mock setup, warm off-white + emerald/amber UI theme, inline SVG icons, Negotiation playbook + 3 scenarios | `frontend/app/globals.css`, `layout.tsx`, 7 restyled components + 4 view class updates (inline SVGs, props unchanged), `content/playbooks/negotiation.json` (level-wise plain-English concepts + verified sources), `content/scenarios/negotiation/{marketplace-laptop,freelance-rate,salary-raise}.json` | |
| 21 Dec | Eren | Google Antigravity | Phase 2 UI polish + Negotiation avatars | Collapsible Playbook guide & sources, live Home progress labels, chat turn counter, mobile-first collapsible Game layout, generated avatars (`dimas.png`, `maya.png`, `hendra.png`) with initials fallback in `MissionCard.tsx` | |
| 21 Dec | Eren | Google Antigravity | Scam Defense playbook, scenario polish + avatars | Replaced TODO sources in `content/playbooks/scam-defense.json` with verified OJK IASC & UK NCSC links, tagged concept levels, tightened hints/debriefs across all 3 scenarios, generated `rina.png`, `budi.png`, and `sarah.png` | |
| 22 Dec | Eren | Google Antigravity | Domains → Category flow, 3 playbooks populated, Boundary Setting live | Grouped 11 categories under 4 domains (`content/categories.json`, `/domain/[domain]`, `frontend/lib/domains.ts`, `globals.css`), filled `boundary-setting.json`, `fact-checking.json`, and `job-interviews.json` playbooks with verified HTTP 200 sources, added 3 Boundary Setting scenarios + `kevin.png`, `dina.png`, `auntie-sari.png` avatars, scaled Home hero cast strip for 9 characters | |
| 22 Dec | Eren | Google Antigravity | Transparent cutout avatars + evaluation/scoring/result upgrade | Converted `kevin.png`, `dina.png`, `auntie-sari.png` to transparent cutouts matching brand `#ffcb2e` hero; fixed `used: false` bug in `scoring.py` and added `/api/evaluate` JSON retry, `hard_lose_turn()`, `validate_item_feedback()`, `validate_key_moments()`, same-language judge prompt, numbered transcript, `raw_score` cap note, end-of-chat banner, `sessionStorage` result cache, annotated chat replay, `lastMissed` focus hints, pytest unit tests, and Boundary Setting `manual_eval.py` scripts | |
| 22 Dec | Krisna | OpenCode | Negotiation lose rules + timeout, scoreboard-first prompt, real Gemini eval for 3 Negotiation scenarios | `timeout_result` (`"win"` default / `"judge"` → chat status `"ended"`, meter kept), sharpened `lose_conditions` (thresholds + exceptions), negotiation wrap-up rule + scoreboard-first character prompt with example, `manual_eval.py` supports all 6 scenarios + `--scenario` repeatable + reply lines; 31 pytest tests. Results: marketplace 100/100/0, freelance 80/80/0, salary 100/50/20 (perfect/average/fail) | |
| 22 Dec | Krisna | Claude Code | Reviewed the Negotiation commits, fixed win rules | `min_turns` (Negotiation: 3) so a game cannot be won on the first reply, Scam Defense win needs proof in the latest message again, 3 new tests | |
| 22 Dec | Krisna | Claude Code | Restyle the whole frontend so it stops looking like a generic AI template | Character cut-outs as the main visual, one flat colour per category, Archivo type, plain-language copy, new favicon; `Portrait`, `Notice`, `lib/levels.ts` added. API and game logic unchanged | |
