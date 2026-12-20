"""One place for all LLM calls. Switch provider with LLM_PROVIDER in .env (gemini | groq | mock)."""
import json
import os
import re

import httpx

TIMEOUT = 30.0


class LLMError(RuntimeError):
    pass


def _provider() -> str:
    return os.getenv("LLM_PROVIDER", "gemini").lower()


def _gemini(system: str, messages: list[dict], temperature: float, json_mode: bool) -> str:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise LLMError("GEMINI_API_KEY is not set")
    model = os.getenv("GEMINI_MODEL", "gemini-flash-latest")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [
            {"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]}
            for m in messages
        ],
        "generationConfig": {"temperature": temperature},
    }
    if json_mode:
        body["generationConfig"]["responseMimeType"] = "application/json"
    r = httpx.post(url, json=body, headers={"x-goog-api-key": key}, timeout=TIMEOUT)
    if r.status_code != 200:
        raise LLMError(f"Gemini {r.status_code}: {r.text[:300]}")
    data = r.json()
    try:
        return "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"])
    except (KeyError, IndexError) as e:
        raise LLMError(f"Unexpected Gemini response: {str(data)[:300]}") from e


def _groq(system: str, messages: list[dict], temperature: float, json_mode: bool) -> str:
    key = os.getenv("GROQ_API_KEY")
    if not key:
        raise LLMError("GROQ_API_KEY is not set")
    body = {
        "model": os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
        "messages": [{"role": "system", "content": system}, *messages],
        "temperature": temperature,
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    r = httpx.post("https://api.groq.com/openai/v1/chat/completions", json=body,
                   headers={"Authorization": f"Bearer {key}"}, timeout=TIMEOUT)
    if r.status_code != 200:
        raise LLMError(f"Groq {r.status_code}: {r.text[:300]}")
    return r.json()["choices"][0]["message"]["content"]


def _mock(system: str, messages: list[dict], temperature: float, json_mode: bool) -> str:
    """Canned answers so the frontend can be built without an API key."""
    if "JUDGE" in system:
        return json.dumps({"items": [], "result": "win", "tips": ["(mock) Add an API key for real feedback."],
                           "red_flags_spotted": []})
    return json.dumps({"reply": "(mock) Hello! Please send me the code we just sent you, quickly.",
                       "meter": 60, "checklist_hit": [], "status": "ongoing"})


PROVIDERS = {"gemini": _gemini, "groq": _groq, "mock": _mock}


def complete(system: str, messages: list[dict], temperature: float = 0.7, json_mode: bool = False) -> str:
    """messages: [{"role": "user" | "assistant", "content": str}]. Returns the model's text."""
    fn = PROVIDERS.get(_provider())
    if fn is None:
        raise LLMError(f"Unknown LLM_PROVIDER '{_provider()}'")
    return fn(system, messages, temperature, json_mode)


def complete_json(system: str, messages: list[dict], temperature: float = 0.7) -> dict:
    text = complete(system, messages, temperature, json_mode=True)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.S)  # tolerate ```json fences
        if match:
            return json.loads(match.group(0))
        raise LLMError(f"Model did not return JSON: {text[:300]}")
