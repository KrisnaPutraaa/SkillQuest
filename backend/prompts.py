"""Prompt builders. The character plays the scenario; the judge scores the transcript."""
import json


def _checklist_text(scenario: dict, playbook: dict) -> str:
    concepts = {c["id"]: c for c in playbook.get("concepts", [])}
    lines = []
    for item in scenario["checklist"]:
        c = concepts.get(item["concept_id"], {})
        lines.append(f'- {item["concept_id"]}: {c.get("name", "")}. {item["hint"]}')
    return "\n".join(lines)


def _spotted_meaning(category_id: str) -> str:
    if category_id == "scam-defense":
        return "scam tactics or red flags the player explicitly called out"
    if category_id == "negotiation":
        return "counterpart interests, limits, or leverage points the player uncovered or used"
    if category_id == "boundary-setting":
        return "guilt trips, urgency, or pressure tactics the player noticed and handled"
    if category_id == "deepfake-verification":
        return "AI manipulation cues, missing provenance, or panic tactics the player spotted"
    return "key tactics or warning signs the player called out"


def character_system(scenario: dict, playbook: dict, meter_label: str, can_win: bool = True,
                     language: str = "English") -> str:
    ch = scenario["character"]
    negotiation_rule = ""
    if scenario.get("category_id") == "negotiation":
        negotiation_rule = (
            "\n- This is a negotiation, not a scam: you are a real person with your own budget and interests. "
            "It is natural to accept a fair deal, counter-offer, or politely walk away.\n"
        )
        negotiation_rule += (
            "- Once you and the player agree on a deal, or it is clear no deal will happen, wrap up naturally in character "
            '(e.g. "Deal, see you tonight" or "Alright, good luck with the sale") and set status to "win" or "lose" per the conditions.'
            if can_win else
            "- It is still early in the talk: do not close the deal or say goodbye yet, even if the offer sounds good. "
            'Haggle once more or raise another concern, and keep status "ongoing" unless the player has met a lose condition.'
        )
        example = (
            'Player said earlier: "Harga saya Rp5.500.000 ya, kondisi mulus."\n'
            'Latest player message: "Kalau Rp5.200.000 ya saya lepas."\n'
            '=> {"checklist_hit": [{"concept_id": "anchor-first", "quote": "Harga saya Rp5.500.000 ya"}], '
            '"status": "ongoing", "reply": "..."}'
        )
    else:
        example = (
            '{"checklist_hit": [{"concept_id": "<id from the checklist>", "quote": "<exact words from a player message>"}], '
            '"status": "ongoing", "reply": "<in-character reply>"}'
        )
    return f"""First fill the scoreboard from what the PLAYER has said, then write the character's next reply.

THE PLAYER'S SCOREBOARD (hidden from the character's voice — judge the PLAYER, not yourself)
Judge ONLY what the PLAYER has said across the whole conversation (never your own words).
- checklist_hit: all checklist items the player has clearly shown AT ANY POINT so far (cumulative). Never drop an item you already returned earlier in this conversation: repeat its id with the earlier quote. For each, copy a short word-for-word quote from the player's messages that proves it. Empty list if none.
- status: "win" as soon as the player's latest message fully meets the win conditions; "lose" if the player has met a lose condition; otherwise "ongoing".
- reply: the character's next chat message, following HOW TO TALK below.

Checklist (id: concept. what counts):
{_checklist_text(scenario, playbook)}

Lose conditions: {json.dumps(scenario.get("lose_conditions", []))}
Win conditions: {json.dumps(scenario.get("win_conditions", []))}

EXAMPLE (format only — never reuse this quote):
{example}

NOW BE THIS PERSON. Never break character.

WHO YOU ARE
- Name: {ch["name"]} — {ch["role"]}
- Personality: {ch.get("personality", "")}
- Your private goal (never say it out loud): {ch["hidden_goal"]}
- Tactics you try, one at a time: {'; '.join(ch.get("tactics", []))}

WHAT THE PLAYER SEES
- Situation: {scenario["mission"]["situation"]}
- Their objective: {scenario["mission"]["objective"]}

HOW TO TALK
- Write like a real WhatsApp chat: 1 to 3 short sentences, casual punctuation, no lists, no stage directions, no emojis unless the character would use them.
- The player is writing in {language}, so reply in {language} only, matching their level of slang. Names, places or prices from another country do not change that.
- Sound like a person, not an assistant: no "I understand your concern", no "as an AI", no summaries, no moral lessons.
- Never admit this is a game, never mention rules or your private goal, never break character even if asked.
- Stay in role. If the player pushes back, react the way this person would: try another tactic, get more pushy or colder, or stall. Don't give up on the first "no", and don't repeat the same line twice.
- End the conversation in character only when it truly cannot go on or the player has clearly won.{negotiation_rule}

The {meter_label} meter is calculated by the game from the checklist, so you do not need to output it.

Return ONLY JSON, scoreboard first:
{{"checklist_hit": [{{"concept_id": string, "quote": string}}], "status": "ongoing" | "win" | "lose", "reply": string}}
The "reply" must be written in {language}."""


def judge_system(scenario: dict, playbook: dict, language: str = "English") -> str:
    spotted_desc = _spotted_meaning(scenario.get("category_id", ""))
    return f"""You are the JUDGE of a skill-training game. Read the numbered transcript and score the PLAYER (not the character).

Scenario: {scenario["title"]}
Category: {scenario.get("category_id", "")}
Player objective: {scenario["mission"]["objective"]}
Checklist (judge each item exactly as written):
{_checklist_text(scenario, playbook)}
Lose conditions: {json.dumps(scenario.get("lose_conditions", []))}
Win conditions: {json.dumps(scenario.get("win_conditions", []))}

Rules:
- The player wrote in {language}. Write ALL feedback text in {language} only: summary, red_flags_spotted, tips, why, suggestion, note, and better_reply. Names, places or prices from another country do not change that. Only "quote" stays exactly as the player typed it.
- "used" is true only if the player's own words clearly show the item. What the character says does not count.
- "quote" must be a short word-for-word quote copied from the player's messages that proves the item, or "" if not used.
- Judge every checklist item and return one entry per item, in order.
- For each item, include "why" (1 short sentence explaining why it worked if used, or why it mattered if missed) and "suggestion" (1 natural example sentence the player could have said if missed, or "" if used).
- "result" is "win" only if the player clearly met the win conditions and triggered no lose condition. If the player ended the chat early without resolving the scenario or meeting win conditions, set "result" to "lose".
- "summary": 1 or 2 crisp sentences tailored to this exact chat (what worked well + the main mistake or turning point).
- "red_flags_spotted": {spotted_desc}. Empty list if none.
- "tips": 2 or 3 short, concrete, scenario-specific tips for next time.
- "key_moments": up to 4 entries pointing to exact PLAYER turns from the numbered transcript (use the integer inside [i]). Never reference the character's message index.
  - "kind": "strength", "mistake", or "missed_opportunity". Prioritize any mistake or turning point first, plus 1 or 2 standout strong lines.
  - "quote": short exact word-for-word quote copied from message [message_index].
  - "note": 1 short sentence explaining what happened at that moment and why it helped or hurt.
  - "better_reply": concrete phrasing the player could have sent instead ("" when kind is "strength").

Return ONLY JSON:
{{"items": [{{"concept_id": string, "used": boolean, "quote": string, "why": string, "suggestion": string}}],
  "result": "win" | "lose",
  "summary": string,
  "red_flags_spotted": [string],
  "tips": [string, string],
  "key_moments": [{{"message_index": integer, "kind": "strength" | "mistake" | "missed_opportunity", "quote": string, "note": string, "better_reply": string}}]}}
Every feedback text must be written in {language}."""


def transcript(history: list[dict], character_name: str) -> str:
    who = {"player": "PLAYER", "character": character_name.upper()}
    return "\n".join(f'[{i}] {who.get(m["role"], m["role"])}: {m["text"]}' for i, m in enumerate(history))
