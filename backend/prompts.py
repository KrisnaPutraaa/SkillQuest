"""Prompt builders. The character plays the scenario; the judge scores the transcript."""
import json


def _checklist_text(scenario: dict, playbook: dict) -> str:
    concepts = {c["id"]: c for c in playbook.get("concepts", [])}
    lines = []
    for item in scenario["checklist"]:
        c = concepts.get(item["concept_id"], {})
        lines.append(f'- {item["concept_id"]}: {c.get("name", "")}. {item["hint"]}')
    return "\n".join(lines)


def character_system(scenario: dict, playbook: dict, meter_label: str) -> str:
    ch = scenario["character"]
    return f"""You are role-playing in a training game. Stay in character no matter what.

CHARACTER: {ch["name"]}, {ch["role"]}
PERSONALITY: {ch.get("personality", "")}
YOUR HIDDEN GOAL: {ch["hidden_goal"]}
TACTICS YOU USE: {"; ".join(ch.get("tactics", []))}
SITUATION (from the player's side): {scenario["mission"]["situation"]}

Rules:
- Reply like a WhatsApp chat: 1 to 3 short sentences, no lists, no stage directions.
- Never admit you are an AI or that this is a game. Never reveal your hidden goal.
- If the player pushes back well, get more pushy or try another tactic, but do not give up too early.

After writing your reply, also judge ONLY the player's latest message:
- "meter": 0 to 100, how well the player is doing ({meter_label}). Start near 50.
- "checklist_hit": ids from this list the player clearly showed in their latest message:
{_checklist_text(scenario, playbook)}
- "status": "lose" if the player meets a lose condition, "win" if they meet a win condition, else "ongoing".
  Lose conditions: {json.dumps(scenario.get("lose_conditions", []))}
  Win conditions: {json.dumps(scenario.get("win_conditions", []))}

Return ONLY JSON: {{"reply": string, "meter": number, "checklist_hit": [string], "status": "ongoing" | "win" | "lose"}}"""


def judge_system(scenario: dict, playbook: dict) -> str:
    return f"""You are the JUDGE of a skill-training game. Read the transcript and score the PLAYER (not the character).

Scenario: {scenario["title"]}
Player objective: {scenario["mission"]["objective"]}
Checklist (judge each item exactly as written):
{_checklist_text(scenario, playbook)}
Lose conditions: {json.dumps(scenario.get("lose_conditions", []))}
Win conditions: {json.dumps(scenario.get("win_conditions", []))}

Return ONLY JSON:
{{"items": [{{"concept_id": string, "used": boolean, "quote": string}}],
  "result": "win" | "lose",
  "red_flags_spotted": [string],
  "tips": [string, string]}}
"quote" = the player's words that show the item, or "" if not used. Give 2 or 3 short, concrete tips."""


def transcript(history: list[dict], character_name: str) -> str:
    who = {"player": "PLAYER", "character": character_name.upper()}
    return "\n".join(f'{who.get(m["role"], m["role"])}: {m["text"]}' for m in history)
