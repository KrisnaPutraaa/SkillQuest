"""Loads game content from ../content (plain JSON). Re-read on every call so edits show up without a restart."""
import json
import re
from pathlib import Path

_HERE = Path(__file__).resolve().parent
# Vercel only ships the backend folder, so its build copies ../content to backend/_content (see vercel.json).
CONTENT_DIR = _HERE / "_content" if (_HERE / "_content").is_dir() else _HERE.parent / "content"

# Fields only the AI may see. Never send these to the browser.
HIDDEN_CHARACTER_FIELDS = {"hidden_goal", "personality", "tactics"}
SAFE_ID = re.compile(r"^[a-z0-9-]+$")  # ids come from URLs; block "../" tricks
HIDDEN_SCENARIO_FIELDS = {"lose_patterns", "lose_on_shared_code", "lose_conditions", "win_conditions", "debrief", "timeout_result", "min_turns"}


def _read(path: Path):
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def get_categories() -> list[dict]:
    return _read(CONTENT_DIR / "categories.json")


def get_playbook(category_id: str) -> dict | None:
    if not SAFE_ID.match(category_id):
        return None
    path = CONTENT_DIR / "playbooks" / f"{category_id}.json"
    return _read(path) if path.exists() else None


def list_scenarios(category_id: str) -> list[dict]:
    if not SAFE_ID.match(category_id):
        return []
    folder = CONTENT_DIR / "scenarios" / category_id
    if not folder.is_dir():
        return []
    scenarios = [_read(p) for p in folder.glob("*.json")]
    return sorted(scenarios, key=lambda s: s.get("level", 0))


def get_scenario(scenario_id: str) -> dict | None:
    """Full scenario, hidden fields included. Backend use only."""
    if not SAFE_ID.match(scenario_id):
        return None
    for path in (CONTENT_DIR / "scenarios").glob(f"*/{scenario_id}.json"):
        return _read(path)
    return None


def public_scenario(s: dict) -> dict:
    """What the browser is allowed to see."""
    character = {k: v for k, v in s["character"].items() if k not in HIDDEN_CHARACTER_FIELDS}
    out = {k: v for k, v in s.items() if k not in HIDDEN_SCENARIO_FIELDS and k != "character"}
    out["character"] = character
    playbook = get_playbook(s["category_id"]) or {"concepts": []}
    concepts = {c["id"]: c for c in playbook["concepts"]}
    out["checklist"] = [
        {"concept_id": item["concept_id"], "hint": item["hint"], "points": item["points"],
         "name": concepts.get(item["concept_id"], {}).get("name", item["concept_id"])}
        for item in s["checklist"]
    ]
    out["playbook"] = playbook
    category = next((c for c in get_categories() if c["id"] == s["category_id"]), {})
    out["meter_label"] = category.get("meter_label", "Score")
    return out


def scenario_card(s: dict) -> dict:
    return {k: s[k] for k in ("id", "category_id", "level", "title", "difficulty") if k in s}
