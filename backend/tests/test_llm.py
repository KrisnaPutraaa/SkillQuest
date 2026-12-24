import httpx
import llm
import pytest


@pytest.fixture
def fake_api(monkeypatch):
    """Answers per model name; records which models were called."""
    calls = []
    answers = {}

    def post(url, json, headers, timeout):
        model = "groq" if "groq.com" in url else url.split("/models/")[1].split(":")[0]
        calls.append(model)
        status = answers.get(model, 200)
        if model == "groq":
            return httpx.Response(status, json={"choices": [{"message": {"content": "from groq"}}]})
        return httpx.Response(status, json={"candidates": [{"content": {"parts": [{"text": f"from {model}"}]}}]})

    monkeypatch.setattr(llm.httpx, "post", post)
    monkeypatch.setattr(llm.time, "sleep", lambda s: None)
    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setenv("GEMINI_MODEL", "lite")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "backup")
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    return calls, answers


def _ask():
    return llm.complete("system", [{"role": "user", "content": "hi"}])


def test_healthy_model_is_called_once(fake_api):
    calls, _ = fake_api
    assert _ask() == "from lite"
    assert calls == ["lite"]


def test_overloaded_model_falls_back_to_the_backup_model(fake_api):
    calls, answers = fake_api
    answers["lite"] = 503
    assert _ask() == "from backup"
    assert calls == ["lite"] * 3 + ["backup"]


def test_groq_is_the_last_resort_when_a_key_is_set(fake_api, monkeypatch):
    _, answers = fake_api
    answers.update(lite=503, backup=503)
    with pytest.raises(llm.LLMError, match="503"):
        _ask()
    monkeypatch.setenv("GROQ_API_KEY", "test")
    assert _ask() == "from groq"


def test_a_bad_request_does_not_trigger_the_fallback(fake_api):
    calls, answers = fake_api
    answers["lite"] = 400
    with pytest.raises(llm.LLMError, match="400"):
        _ask()
    assert calls == ["lite"]


def test_connection_problems_count_as_busy(fake_api, monkeypatch):
    def offline(*args, **kwargs):
        raise httpx.ConnectError("no network")

    monkeypatch.setattr(llm.httpx, "post", offline)
    with pytest.raises(llm.LLMBusy):
        _ask()


@pytest.mark.parametrize("text", ["plain chat text", "{broken json}", "[1, 2]"])
def test_bad_json_is_reported_as_an_llm_error(monkeypatch, text):
    monkeypatch.setattr(llm, "complete", lambda *args, **kwargs: text)
    with pytest.raises(llm.LLMError, match="^Model did not return JSON"):
        llm.complete_json("system", [])


def test_json_inside_code_fences_is_accepted(monkeypatch):
    monkeypatch.setattr(llm, "complete", lambda *args, **kwargs: '```json\n{"reply": "hi"}\n```')
    assert llm.complete_json("system", []) == {"reply": "hi"}


def test_a_timeout_goes_straight_to_the_backup_model(fake_api, monkeypatch):
    calls, _ = fake_api
    working_post = llm.httpx.post

    def slow_first_model(url, **kwargs):
        if "/models/lite" in url:
            calls.append("lite")
            raise httpx.ReadTimeout("slow")
        return working_post(url, **kwargs)

    monkeypatch.setattr(llm.httpx, "post", slow_first_model)
    assert _ask() == "from backup"
    assert calls == ["lite", "backup"]


@pytest.mark.parametrize("body", [{"candidates": None}, {"candidates": []}, {"candidates": [{"content": {}}]}])
def test_an_empty_gemini_answer_is_an_llm_error(fake_api, monkeypatch, body):
    monkeypatch.setattr(llm.httpx, "post", lambda *args, **kwargs: httpx.Response(200, json=body))
    with pytest.raises(llm.LLMError, match="Unexpected Gemini response"):
        _ask()
