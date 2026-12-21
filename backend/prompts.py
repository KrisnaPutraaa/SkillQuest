"""Prompt builders. The character plays the scenario; the judge scores the transcript."""
import json


def _checklist_text(scenario: dict, playbook: dict) -> str:
    concepts = {c["id"]: c for c in playbook.get("concepts", [])}
    lines = []
    for item in scenario["checklist"]:
        c = concepts.get(item["concept_id"], {})
        lines.append(f'- {item["concept_id"]}: {c.get("name", "")}. {item["hint"]}')
    return "\n".join(lines)


def character_system(scenario: dict, playbook: dict, meter_label: str, can_win: bool = True) -> str:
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
- Reply in the same language the player uses (Indonesian or English), including their slang.
- Sound like a person, not an assistant: no "I understand your concern", no "as an AI", no summaries, no moral lessons.
- Never admit this is a game, never mention rules or your private goal, never break character even if asked.
- Stay in role. If the player pushes back, react the way this person would: try another tactic, get more pushy or colder, or stall. Don't give up on the first "no", and don't repeat the same line twice.
- End the conversation in character only when it truly cannot go on or the player has clearly won.{negotiation_rule}

The {meter_label} meter is calculated by the game from the checklist, so you do not need to output it.

Return ONLY JSON, scoreboard first:
{{"checklist_hit": [{{"concept_id": string, "quote": string}}], "status": "ongoing" | "win" | "lose", "reply": string}}"""


def judge_system(scenario: dict, playbook: dict) -> str:
    return f"""You are the JUDGE of a skill-training game. Read the transcript and score the PLAYER (not the character).

Scenario: {scenario["title"]}
Player objective: {scenario["mission"]["objective"]}
Checklist (judge each item exactly as written):
{_checklist_text(scenario, playbook)}
Lose conditions: {json.dumps(scenario.get("lose_conditions", []))}
Win conditions: {json.dumps(scenario.get("win_conditions", []))}

Rules:
- "used" is true only if the player's own words clearly show the item. What the character says does not count.
- "quote" must be a short word-for-word quote copied from the player's messages that proves the item, or "" if not used.
- Judge every checklist item and return one entry per item, in order.
- "result" is "win" only if the player met the win conditions and no lose condition; otherwise "lose".
- "red_flags_spotted": tactics the player called out. "tips": 2 or 3 short, concrete tips for next time.

Return ONLY JSON:
{{"items": [{{"concept_id": string, "used": boolean, "quote": string}}],
  "result": "win" | "lose",
  "red_flags_spotted": [string],
  "tips": [string, string]}}"""


def transcript(history: list[dict], character_name: str) -> str:
    who = {"player": "PLAYER", "character": character_name.upper()}
    return "\n".join(f'{who.get(m["role"], m["role"])}: {m["text"]}' for m in history)
