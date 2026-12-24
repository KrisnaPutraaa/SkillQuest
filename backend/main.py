"""Practice Before It's Real API. Stateless: the browser sends the whole chat history on every call.

Run:  uvicorn main:app --reload --port 8000   (docs at http://localhost:8000/docs)
"""
import logging
import os
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

load_dotenv()

import content  # noqa: E402
import llm  # noqa: E402
import prompts  # noqa: E402
import scoring  # noqa: E402

log = logging.getLogger("uvicorn.error")
MAX_HISTORY_TEXT = 2000

app = FastAPI(title="Practice Before It's Real API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Msg(BaseModel):
    role: Literal["player", "character"]
    text: str = Field(max_length=MAX_HISTORY_TEXT)

    @field_validator("text")
    @classmethod
    def _clean(cls, v: str) -> str:
        return scoring.clean_text(v)


class ChatRequest(BaseModel):
    scenario_id: str
    history: list[Msg] = Field(default_factory=list, max_length=60)
    message: str = Field(min_length=1, max_length=1000)  # same limit as MAX_MESSAGE_LENGTH in frontend/lib/text.ts
    known_hits: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("message")
    @classmethod
    def _must_be_readable(cls, v: str) -> str:
        v = scoring.clean_text(v)
        if not scoring.has_visible_text(v):
            raise ValueError("The message has no visible text")
        return v


class ChatResponse(BaseModel):
    reply: str
    meter: int
    checklist_hit: list[str]
    status: Literal["ongoing", "win", "lose", "ended"]


class EvaluateRequest(BaseModel):
    scenario_id: str
    history: list[Msg] = Field(max_length=60)


class ItemFeedback(BaseModel):
    concept_id: str
    used: bool
    quote: str = ""
    why: str = ""
    suggestion: str = ""


class KeyMoment(BaseModel):
    message_index: int
    kind: Literal["strength", "mistake", "missed_opportunity"]
    quote: str = ""
    note: str
    better_reply: str = ""


class EvaluateResponse(BaseModel):
    result: Literal["win", "lose"]
    score: int
    raw_score: int | None = None
    summary: str = ""
    used: list[str]
    missed: list[str]
    red_flags_spotted: list[str]
    tips: list[str]
    debrief: str
    item_feedback: list[ItemFeedback] = Field(default_factory=list)
    key_moments: list[KeyMoment] = Field(default_factory=list)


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


def _ai_unavailable(e: llm.LLMError) -> HTTPException:
    """Keep the provider's raw answer in the server log; the player never needs to see it."""
    log.error("LLM call failed: %s", e)
    return HTTPException(502, "The AI is not answering right now. Please try again in a moment.")


def _complete_json_with_retry(system: str, messages: list[dict], temperature: float) -> dict:
    try:
        return llm.complete_json(system, messages, temperature=temperature)
    except llm.LLMError as e:
        # Gemini sometimes answers with plain chat text instead of the JSON envelope; ask once more.
        if not str(e).startswith("Model did not return JSON"):
            raise
        return llm.complete_json(system, messages, temperature=temperature)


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
    system = prompts.character_system(s, playbook, meter_label, can_win, scoring.player_language(player_msgs))
    llm_messages = _to_llm_messages(history)
    try:
        out = _complete_json_with_retry(system, llm_messages, temperature=0.4)
    except llm.LLMError as e:
        raise _ai_unavailable(e)

    all_ids = [i["concept_id"] for i in s["checklist"]]
    hits = set(scoring.validate_hits(s, out.get("checklist_hit", []), player_msgs))
    hits |= set(req.known_hits) & set(all_ids)  # keep items already proven earlier; meter never drops

    status = out.get("status") if out.get("status") in ("ongoing", "win", "lose") else "ongoing"
    # A win must be backed by something the player actually said. In Scam Defense the latest message itself must
    # prove it. Other talks can close on a short "Deal!" or "Thanks, see you Monday", so earlier evidence counts.
    if s["category_id"] == "scam-defense":
        win_proof = scoring.validate_hits(s, out.get("checklist_hit", []), [req.message])
    else:
        win_proof = hits
    if status == "win" and not (can_win and win_proof):
        status = "ongoing"
    if status == "ongoing" and player_turns >= s.get("max_turns", 12):
        # Scam Defense: surviving the turn limit counts as a win. Negotiation ("judge"): let /api/evaluate decide.
        status = "ended" if s.get("timeout_result") == "judge" else "win"
    return ChatResponse(
        reply=scoring.as_text(out.get("reply"))[:MAX_HISTORY_TEXT] or "...",  # it comes back as history next turn
        meter=scoring.compute_meter(s, hits, status == "lose"),
        checklist_hit=[cid for cid in all_ids if cid in hits],
        status=status,
    )


@app.post("/api/evaluate", response_model=EvaluateResponse)
def evaluate(req: EvaluateRequest):
    s, playbook = _load(req.scenario_id)
    history_dicts = [m.model_dump() for m in req.history]
    player_msgs = [m["text"] for m in history_dicts if m["role"] == "player" and scoring.has_visible_text(m["text"])]
    all_ids = [i["concept_id"] for i in s["checklist"]]

    if not player_msgs:
        return EvaluateResponse(
            result="lose",
            score=0,
            raw_score=0,
            summary="Send at least one reply before ending the chat to get personalized feedback.",
            used=[],
            missed=all_ids,
            red_flags_spotted=[],
            tips=["Start with a clear response using the first checklist hint."],
            debrief=s.get("debrief", ""),
            item_feedback=[ItemFeedback(**x) for x in scoring.validate_item_feedback(s, [], [], set())],
            key_moments=[],
        )

    hard_turn = scoring.hard_lose_turn(s, history_dicts)
    lost_by_rule = hard_turn is not None

    # Judge the whole chat as one text, so a single stray message does not flip the feedback language.
    language = scoring.player_language([" ".join(player_msgs)])
    transcript = prompts.transcript(history_dicts, s["character"]["name"])
    try:
        out = _complete_json_with_retry(
            prompts.judge_system(s, playbook, language),
            [{"role": "user", "content": f"{transcript}\n\n(End of transcript. Write all feedback in {language}.)"}],
            temperature=0,
        )
    except llm.LLMError as e:
        raise _ai_unavailable(e)

    raw_items = out.get("items", []) if isinstance(out.get("items"), list) else []
    raw_moments = out.get("key_moments", []) if isinstance(out.get("key_moments"), list) else []
    used = set(scoring.validate_hits(s, raw_items, player_msgs))
    lost = lost_by_rule or out.get("result") == "lose"
    raw_score = scoring.compute_raw_score(s, used)
    score = scoring.compute_score(s, used, lost)

    return EvaluateResponse(
        result="lose" if lost else "win",
        score=score,
        raw_score=raw_score,
        summary=scoring.as_text(out.get("summary")),
        used=[c for c in all_ids if c in used],
        missed=[c for c in all_ids if c not in used],
        red_flags_spotted=scoring.as_text_list(out.get("red_flags_spotted")),
        tips=scoring.as_text_list(out.get("tips"))[:3],
        debrief=s.get("debrief", ""),
        item_feedback=[
            ItemFeedback(**x) for x in scoring.validate_item_feedback(s, raw_items, player_msgs, used)
        ],
        key_moments=[
            KeyMoment(**x) for x in scoring.validate_key_moments(raw_moments, history_dicts, hard_turn)
        ],
    )
