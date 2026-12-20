"""Hard rules (no AI) + score math. The LLM never decides the number; Python does."""
import re

LOSE_SCORE_CAP = 30


def hard_lose(scenario: dict, player_messages: list[str]) -> bool:
    """True if any player message matches a lose_patterns regex from the scenario JSON."""
    patterns = scenario.get("lose_patterns", [])
    return any(re.search(p, msg, re.I) for p in patterns for msg in player_messages)


def compute_score(scenario: dict, used_ids: set[str], lost: bool) -> int:
    score = sum(item["points"] for item in scenario["checklist"] if item["concept_id"] in used_ids)
    score = max(0, min(100, score))
    if lost:
        score = min(score, LOSE_SCORE_CAP)
    return score
