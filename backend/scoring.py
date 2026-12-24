"""Hard rules (no AI) + score math + quote/index verification. The LLM never decides the number; Python does."""
import re
import unicodedata

LOSE_SCORE_CAP = 30
VALID_MOMENT_KINDS = ("strength", "mistake", "missed_opportunity")


JOINERS = "\u200c\u200d"  # needed by Persian and by combined emoji, so they stay in the text
BLANK_LETTERS = "\u115f\u1160\u2800\u3164\uffa0"  # Unicode calls these letters or symbols, but they draw nothing


def clean_text(text: str) -> str:
    """Drop invisible characters (zero-width spaces, direction marks, control codes) and trim the ends."""
    return "".join(
        c for c in text if c in "\n\t" or c in JOINERS or unicodedata.category(c) not in ("Cf", "Cc", "Cs")
    ).strip()


def has_visible_text(text: str) -> bool:
    """True if there is at least one letter, digit, punctuation mark, symbol or emoji to read."""
    return any(unicodedata.category(c)[0] in "LNPS" and c not in BLANK_LETTERS for c in text)


def _rule_text(text: str) -> str:
    """What the lose_patterns see: nothing invisible may split up a code."""
    return re.sub(rf"[{JOINERS}\ufe00-\ufe0f]", "", clean_text(text))


def hard_lose(scenario: dict, player_messages: list[str]) -> bool:
    """True if any player message matches a lose_patterns regex from the scenario JSON."""
    patterns = scenario.get("lose_patterns", [])
    return any(re.search(p, _rule_text(msg), re.I) for p in patterns for msg in player_messages)


def hard_lose_turn(scenario: dict, history: list[dict]) -> tuple[int, str] | None:
    """Return (message_index, matched_text) for the first player message triggering lose_patterns."""
    patterns = scenario.get("lose_patterns", [])
    if not patterns:
        return None
    for idx, msg in enumerate(history):
        if msg.get("role") != "player":
            continue
        text = _rule_text(str(msg.get("text", "")))
        for p in patterns:
            m = re.search(p, text, re.I)
            if m:
                return idx, m.group(0)
    return None


def as_text(value) -> str:
    """LLM fields may be null; never let that become the word "None" on screen."""
    return "" if value is None else str(value).strip()


def as_text_list(value) -> list[str]:
    """Same idea for list fields: null or a wrong type becomes an empty list, blank entries are dropped."""
    return [t for t in map(as_text, value) if t] if isinstance(value, list) else []


def normalize(text: str) -> str:
    """Lowercase, turn punctuation into spaces, collapse whitespace. For quote matching."""
    return " ".join(re.sub(r"[^\w\s]", " ", text.lower()).split())


# Common words that exist in only one of the two languages. Enough to tell them apart without an extra library.
INDONESIAN_WORDS = frozenset(
    "saya aku gue gua kamu anda kak pak bu bang yang tidak nggak gak ga enggak tak bukan bisa akan mau dan di ke dari "
    "untuk ini itu ya dong deh sih kok aja saja sudah udah belum jangan kalau kalo dengan apa kenapa siapa berapa "
    "terima kasih makasih maaf tolong dulu nanti sekarang lagi juga karena tapi atau ada boleh baik".split()
)
ENGLISH_WORDS = frozenset(
    "i you he she we they my your me the an and or but not no yes is are was am be do don does did can could will "
    "would won what why who how this that it to of for with from have has if when please thanks thank sorry okay "
    "now just any there here hello hi".split()
)


def player_language(messages: list[str]) -> str:
    """"Indonesian" or "English". The newest message that gives a clear answer decides; English if none does."""
    for msg in reversed(messages):
        words = normalize(msg).split()
        indonesian = sum(w in INDONESIAN_WORDS for w in words)
        english = sum(w in ENGLISH_WORDS for w in words)
        if indonesian != english:
            return "Indonesian" if indonesian > english else "English"
    return "English"


def _quote_in(quote: str, target_text: str) -> bool:
    q = normalize(quote)
    if not q:
        return False
    return bool(re.search(rf"(?<!\w){re.escape(q)}(?!\w)", normalize(target_text)))


def validate_hits(scenario: dict, hits: list, player_messages: list[str]) -> list[str]:
    """Keep checklist hits with used != False whose quote is really in the player's words. Returns concept ids in order."""
    valid_ids = [item["concept_id"] for item in scenario["checklist"]]
    haystack = " ".join(normalize(m) for m in player_messages)
    found = set()
    for hit in hits if isinstance(hits, list) else []:  # the model sometimes sends null
        if not isinstance(hit, dict):
            continue
        if hit.get("used") is False:
            continue
        quote = normalize(as_text(hit.get("quote")))
        cid = hit.get("concept_id")
        if not quote or cid not in valid_ids:
            continue
        if re.search(rf"(?<!\w){re.escape(quote)}(?!\w)", haystack):
            found.add(cid)
    return [cid for cid in valid_ids if cid in found]


def validate_item_feedback(
    scenario: dict,
    raw_items: list,
    player_messages: list[str],
    used_ids: set[str],
) -> list[dict]:
    """Align per-item coaching strictly with Python's validated used_ids and verified player quotes."""
    haystack = " ".join(normalize(m) for m in player_messages)
    by_id: dict[str, dict] = {}
    for raw in raw_items:
        if not isinstance(raw, dict):
            continue
        cid = raw.get("concept_id")
        if isinstance(cid, str) and cid not in by_id:
            by_id[cid] = raw

    result: list[dict] = []
    for item in scenario["checklist"]:
        cid = item["concept_id"]
        raw = by_id.get(cid, {})
        used = cid in used_ids

        raw_quote = as_text(raw.get("quote"))
        quote = ""
        if used and raw_quote:
            nq = normalize(raw_quote)
            if nq and re.search(rf"(?<!\w){re.escape(nq)}(?!\w)", haystack):
                quote = raw_quote

        why = as_text(raw.get("why"))
        if not why:
            why = item.get("hint", "")
        suggestion = "" if used else as_text(raw.get("suggestion"))

        result.append({
            "concept_id": cid,
            "used": used,
            "quote": quote,
            "why": why,
            "suggestion": suggestion,
        })
    return result


def validate_key_moments(
    raw_moments: list,
    history: list[dict],
    hard_turn: tuple[int, str] | None = None,
    max_items: int = 4,
) -> list[dict]:
    """Verify every key moment points to a real PLAYER message index and (when given) a real quote in it."""
    validated: list[dict] = []
    seen: set[tuple[int, str]] = set()

    for raw in raw_moments:
        if not isinstance(raw, dict):
            continue
        idx = raw.get("message_index")
        if isinstance(idx, bool) or not isinstance(idx, int):
            continue
        if idx < 0 or idx >= len(history) or history[idx].get("role") != "player":
            continue
        kind = raw.get("kind")
        if kind not in VALID_MOMENT_KINDS:
            continue
        note = as_text(raw.get("note"))
        if not note:
            continue

        msg_text = str(history[idx].get("text", ""))
        raw_quote = as_text(raw.get("quote"))
        quote = raw_quote if (raw_quote and _quote_in(raw_quote, msg_text)) else ""
        if raw_quote and not quote:
            # Drop hallucinated quotes so we never attribute words the player did not write.
            continue

        better_reply = "" if kind == "strength" else as_text(raw.get("better_reply"))
        key = (idx, kind)
        if key in seen:
            continue
        seen.add(key)
        validated.append({
            "message_index": idx,
            "kind": kind,
            "quote": quote,
            "note": note,
            "better_reply": better_reply,
        })

    if hard_turn is not None:
        h_idx, matched = hard_turn
        existing_mistake = any(m["message_index"] == h_idx and m["kind"] == "mistake" for m in validated)
        if not existing_mistake and 0 <= h_idx < len(history):
            validated.append({
                "message_index": h_idx,
                "kind": "mistake",
                "quote": matched,
                "note": f'Triggered an instant-loss rule by sharing "{matched}". Never send sensitive codes or restricted details in chat.',
                "better_reply": "Refuse to share the code and verify through the official app or phone number.",
            })

    validated.sort(key=lambda m: (m["message_index"], 0 if m["kind"] == "mistake" else 1))
    if len(validated) > max_items:
        # Keep any guaranteed hard-lose mistake even when trimming to max_items.
        if hard_turn is not None:
            h_idx = hard_turn[0]
            pinned = [m for m in validated if m["message_index"] == h_idx and m["kind"] == "mistake"][:1]
            others = [m for m in validated if m not in pinned][: max(0, max_items - len(pinned))]
            validated = sorted(pinned + others, key=lambda m: m["message_index"])
        else:
            validated = validated[:max_items]
    return validated


def compute_raw_score(scenario: dict, used_ids: set[str]) -> int:
    score = sum(item["points"] for item in scenario["checklist"] if item["concept_id"] in used_ids)
    return max(0, min(100, score))


def compute_score(scenario: dict, used_ids: set[str], lost: bool) -> int:
    score = compute_raw_score(scenario, used_ids)
    if lost:
        score = min(score, LOSE_SCORE_CAP)
    return score


def compute_meter(scenario: dict, used_ids: set[str], lost: bool) -> int:
    """Live meter: 50 at the start, +half of checklist points earned so far, 0 on a loss. 100 = full checklist."""
    if lost:
        return 0
    earned = sum(item["points"] for item in scenario["checklist"] if item["concept_id"] in used_ids)
    return max(0, min(100, 50 + earned // 2))
