# content/ — game content (plain JSON)

Edit these files by hand. The backend loads them on every request, so no code changes are needed to add a scenario.

- `categories.json` — the category cards on the Home screen. `status`: `"live"` or `"coming_soon"`.
- `playbooks/<category_id>.json` — key concepts for a category (+ credited sources).
- `scenarios/<category_id>/<scenario_id>.json` — one file per level. The file name must equal its `id`.

## Scenario fields

| Field | Shown to player? | What it does |
|---|---|---|
| `id`, `category_id`, `level`, `title`, `difficulty` | yes | `level` 1, 2, 3 = unlock order |
| `character.name`, `role`, `avatar` | yes | avatar image goes in `frontend/public/avatars/` |
| `character.hidden_goal`, `personality`, `tactics` | **no** | only the AI sees these |
| `mission.objective`, `mission.situation` | yes | mission card |
| `opening_message` | yes | the character's first chat bubble |
| `sms` | yes | optional `{from, text, trigger_pattern}`: a text message pinned above the chat. The AI never sees it. With `trigger_pattern` (regex) it slides in once a character reply matches, or after two replies at the latest; without it, it shows from the start. If it holds a code, add a `lose_patterns` entry for that code |
| `voice_clip` | yes | optional `{src, label, duration, transcript}`: a voice note under `opening_message`. `src` is a file in `frontend/public/audio/`. Always labelled "Simulated audio"; the AI never hears it |
| `video_clip` | yes | optional `{src, poster, label, duration, transcript}`: same idea, files in `frontend/public/video/` |
| `checklist[]` | hints only | `concept_id` must exist in the category playbook; `points` must add up to 100 |
| `lose_patterns[]` | no | regex rules checked on the player's messages; a match = instant LOSE |
| `lose_on_shared_code` | no | `true` = instant LOSE when the player shares a 6-digit code, also typed as `123 456`, `123-456` or `OTP123456`. Amounts, phone numbers and codes inside a clear refusal don't count |
| `lose_conditions`, `win_conditions` | no | plain-English rules for the AI judge |
| `max_turns` | yes | game ends after this many player messages |
| `min_turns` | no | the player cannot win before this many messages (default 1; Negotiation uses 3 so a game never ends on the first reply). Losing early is still possible |
| `timeout_result` | no | `"win"` (default, e.g. Scam Defense: surviving the limit is a win) or `"judge"` (e.g. Negotiation: chat returns `status: "ended"` and `/api/evaluate` lets the judge decide) |
| `debrief` | after the game | "what was really going on" text on the result screen |

Copy `scenarios/scam-defense/fake-bank-otp.json` as a template for new scenarios.
