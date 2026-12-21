"""SkillQuest API. Stateless: the browser sends the whole chat history on every call.

Run:  uvicorn main:app --reload --port 8000   (docs at http://localhost:8000/docs)
"""
import os
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

import content  # noqa: E402
import llm  # noqa: E402
import prompts  # noqa: E402
import scoring  # noqa: E402

app = FastAPI(title="SkillQuest API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Msg(BaseModel):
    role: Literal["player", "character"]
    text: str = Field(max_length=2000)


class ChatRequest(BaseModel):
    scenario_id: str
    history: list[Msg] = Field(default_factory=list, max_length=60)
    message: str = Field(min_length=1, max_length=1000)
    known_hits: list[str] = Field(default_factory=list, max_length=20)


class ChatResponse(BaseModel):
    reply: str
    meter: int
    checklist_hit: list[str]
    status: Literal["ongoing", "win", "lose", "ended"]


class EvaluateRequest(BaseModel):
    scenario_id: str
    history: list[Msg] = Field(max_length=60)


class EvaluateResponse(BaseModel):
    result: Literal["win", "lose"]
    score: int
    used: list[str]
    missed: list[str]
    red_flags_spotted: list[str]
    tips: list[str]
    debrief: str


def _load(scenario_id: str) -> tuple[dict, dict]:
    s = content.get_scenario(scenario_id)
    if s is None:
        raise HTTPException(404, f"Scenario '{scenario_id}' not found")
    return s, content.get_playbook(s["category_id"]) or {"concepts": []}


def _to_llm_messages(history: list[Msg]) -> list[dict]:
    # Start with a user turn: some providers require the first message to come from the user.
    msgs = [{"role": "user", "content": "(The conversation starts.)"}]
    for m in history:
        msgs.append({"role": "assistant" if m.role == "character" else "user", "content": m.text})
    return msgs


@app.get("/api/health")
def health():
    return {"ok": True, "provider": os.getenv("LLM_PROVIDER", "gemini")}


@app.get("/api/categories")
def categories():
    return content.get_categories()


@app.get("/api/categories/{category_id}/scenarios")
def scenarios(category_id: str):
    return [content.scenario_card(s) for s in content.list_scenarios(category_id)]


@app.get("/api/scenarios/{scenario_id}")
def scenario(scenario_id: str):
    s, _ = _load(scenario_id)
    return content.public_scenario(s)


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    s, playbook = _load(req.scenario_id)
    history = [*req.history, Msg(role="player", text=req.message)]

    # Hard rule first: e.g. the player typed a 6-digit code -> instant lose, no AI needed.
    if scoring.hard_lose(s, [req.message]):
        return ChatResponse(reply="Thank you! 🙏 Processing now...", meter=0, checklist_hit=[], status="lose")

    meter_label = content.public_scenario(s)["meter_label"]
    player_msgs = [m.text for m in history if m.role == "player"]
    player_turns = len(player_msgs)
    can_win = player_turns >= s.get("min_turns", 1)
    system = prompts.character_system(s, playbook, meter_label, can_win)
    llm_messages = _to_llm_messages(history)
    try:
        try:
            out = llm.complete_json(system, llm_messages, temperature=0.4)
        except llm.LLMError as e:
            # Gemini sometimes answers with plain chat text instead of the JSON envelope; ask once more.
            if not str(e).startswith("Model did not return JSON"):
                raise
            out = llm.complete_json(system, llm_messages, temperature=0.4)
    except llm.LLMError as e:
        raise HTTPException(502, str(e))

    all_ids = [i["concept_id"] for i in s["checklist"]]
    hits = set(scoring.validate_hits(s, out.get("checklist_hit", []), player_msgs))
    hits |= set(req.known_hits) & set(all_ids)  # keep items already proven earlier; meter never drops

    status = out.get("status") if out.get("status") in ("ongoing", "win", "lose") else "ongoing"
    # A win must be backed by something the player actually said. A negotiation can close on a short "Deal!",
    # so earlier evidence counts there; everywhere else the latest message itself must prove it.
    if s["category_id"] == "negotiation":
        win_proof = hits
    else:
        win_proof = scoring.validate_hits(s, out.get("checklist_hit", []), [req.message])
    if status == "win" and not (can_win and win_proof):
        status = "ongoing"
    if status == "ongoing" and player_turns >= s.get("max_turns", 12):
        # Scam Defense: surviving the turn limit counts as a win. Negotiation ("judge"): let /api/evaluate decide.
        status = "ended" if s.get("timeout_result") == "judge" else "win"
    return ChatResponse(
        reply=str(out.get("reply", "...")),
        meter=scoring.compute_meter(s, hits, status == "lose"),
        checklist_hit=[cid for cid in all_ids if cid in hits],
        status=status,
    )


@app.post("/api/evaluate", response_model=EvaluateResponse)
def evaluate(req: EvaluateRequest):
    s, playbook = _load(req.scenario_id)
    player_msgs = [m.text for m in req.history if m.role == "player"]
    lost_by_rule = scoring.hard_lose(s, player_msgs)

    try:
        out = llm.complete_json(
            prompts.judge_system(s, playbook),
            [{"role": "user", "content": prompts.transcript([m.model_dump() for m in req.history], s["character"]["name"])}],
            temperature=0,
        )
    except llm.LLMError as e:
        raise HTTPException(502, str(e))

    all_ids = [i["concept_id"] for i in s["checklist"]]
    used = set(scoring.validate_hits(s, out.get("items", []), player_msgs))
    lost = lost_by_rule or out.get("result") == "lose" or not player_msgs
    return EvaluateResponse(
        result="lose" if lost else "win",
        score=scoring.compute_score(s, used, lost),
        used=[c for c in all_ids if c in used],
        missed=[c for c in all_ids if c not in used],
        red_flags_spotted=[str(x) for x in out.get("red_flags_spotted", [])],
        tips=[str(x) for x in out.get("tips", [])][:3],
        debrief=s.get("debrief", ""),
    )
