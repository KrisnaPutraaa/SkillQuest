"""One place for all LLM calls. Switch provider with LLM_PROVIDER in .env (gemini | groq | mock)."""
import json
import os
import re
import time

import httpx

TIMEOUT = 30.0
BUSY_STATUSES = (429, 500, 502, 503)


class LLMError(RuntimeError):
    pass


class LLMBusy(LLMError):
    """The provider is overloaded, rate-limited or not answering. Another model may still work."""


def _raise_for_status(name: str, r: httpx.Response) -> None:
    if r.status_code != 200:
        error = LLMBusy if r.status_code in BUSY_STATUSES else LLMError
        raise error(f"{name} {r.status_code}: {r.text[:300]}")


def _post_with_retry(url: str, body: dict, headers: dict, retries: int = 2) -> httpx.Response:
    """Free tiers often answer 429/503 ("high demand") for a moment; wait and try again."""
    for attempt in range(retries + 1):
        try:
            r = httpx.post(url, json=body, headers=headers, timeout=TIMEOUT)
        except httpx.TimeoutException as e:
            if attempt == retries:
                raise LLMBusy("LLM request timed out") from e
            continue
        if r.status_code not in BUSY_STATUSES or attempt == retries:
            return r
        time.sleep(1.5 * (attempt + 1))
    return r


def _provider() -> str:
    return os.getenv("LLM_PROVIDER", "gemini").lower()


def _gemini(system: str, messages: list[dict], temperature: float, json_mode: bool) -> str:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise LLMError("GEMINI_API_KEY is not set")
    model = os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest")
    backup = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-flash-latest")
    try:
        return _gemini_call(model, key, system, messages, temperature, json_mode)
    except LLMBusy:
        if not backup or backup == model:
            raise
        # "High demand" is per model, so a slower sibling usually still answers.
        return _gemini_call(backup, key, system, messages, temperature, json_mode, retries=1)


def _gemini_call(model: str, key: str, system: str, messages: list[dict], temperature: float, json_mode: bool,
                 retries: int = 2) -> str:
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
    r = _post_with_retry(url, body, {"x-goog-api-key": key}, retries)
    _raise_for_status("Gemini", r)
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
    r = _post_with_retry("https://api.groq.com/openai/v1/chat/completions", body, {"Authorization": f"Bearer {key}"})
    _raise_for_status("Groq", r)
    return r.json()["choices"][0]["message"]["content"]


def _mock(system: str, messages: list[dict], temperature: float, json_mode: bool) -> str:
    """Canned answers so the frontend can be built without an API key."""
    if "JUDGE" in system:
        return json.dumps({
            "items": [],
            "result": "win",
            "summary": "(mock) Add a real API key in backend/.env to get tailored coaching and mistake highlights.",
            "tips": ["(mock) Add an API key for real feedback."],
            "red_flags_spotted": [],
            "key_moments": [],
        })
    return json.dumps({"reply": "(mock) Hello! Please send me the code we just sent you, quickly.",
                       "meter": 60, "checklist_hit": [], "status": "ongoing"})


PROVIDERS = {"gemini": _gemini, "groq": _groq, "mock": _mock}


def complete(system: str, messages: list[dict], temperature: float = 0.7, json_mode: bool = False) -> str:
    """messages: [{"role": "user" | "assistant", "content": str}]. Returns the model's text."""
    fn = PROVIDERS.get(_provider())
    if fn is None:
        raise LLMError(f"Unknown LLM_PROVIDER '{_provider()}'")
    try:
        return fn(system, messages, temperature, json_mode)
    except LLMBusy:
        if fn is not _gemini or not os.getenv("GROQ_API_KEY"):
            raise
        return _groq(system, messages, temperature, json_mode)


def complete_json(system: str, messages: list[dict], temperature: float = 0.7) -> dict:
    text = complete(system, messages, temperature, json_mode=True)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.S)  # tolerate ```json fences
        if match:
            return json.loads(match.group(0))
        raise LLMError(f"Model did not return JSON: {text[:300]}")
