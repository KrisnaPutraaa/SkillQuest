"""Hard rules (no AI) + score math. The LLM never decides the number; Python does."""
import re

LOSE_SCORE_CAP = 30


def hard_lose(scenario: dict, player_messages: list[str]) -> bool:
    """True if any player message matches a lose_patterns regex from the scenario JSON."""
    patterns = scenario.get("lose_patterns", [])
    return any(re.search(p, msg, re.I) for p in patterns for msg in player_messages)


def normalize(text: str) -> str:
    """Lowercase, turn punctuation into spaces, collapse whitespace. For quote matching."""
    return " ".join(re.sub(r"[^\w\s]", " ", text.lower()).split())


def validate_hits(scenario: dict, hits: list, player_messages: list[str]) -> list[str]:
    """Keep checklist hits whose quote is really in the player's words. Returns concept ids in checklist order."""
    valid_ids = [item["concept_id"] for item in scenario["checklist"]]
    haystack = " ".join(normalize(m) for m in player_messages)
    found = set()
    for hit in hits:
        if not isinstance(hit, dict):
            continue
        quote = normalize(str(hit.get("quote", "")))
        cid = hit.get("concept_id")
        if not quote or cid not in valid_ids:
            continue
        if re.search(rf"(?<!\w){re.escape(quote)}(?!\w)", haystack):
            found.add(cid)
    return [cid for cid in valid_ids if cid in found]


def compute_score(scenario: dict, used_ids: set[str], lost: bool) -> int:
    score = sum(item["points"] for item in scenario["checklist"] if item["concept_id"] in used_ids)
    score = max(0, min(100, score))
    if lost:
        score = min(score, LOSE_SCORE_CAP)
    return score


def compute_meter(scenario: dict, used_ids: set[str], lost: bool) -> int:
    """Live meter: 50 at the start, +half of checklist points earned so far, 0 on a loss. 100 = full checklist."""
    if lost:
        return 0
    earned = sum(item["points"] for item in scenario["checklist"] if item["concept_id"] in used_ids)
    return max(0, min(100, 50 + earned // 2))
