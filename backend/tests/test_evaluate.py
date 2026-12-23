import llm
import main
from fastapi.testclient import TestClient

client = TestClient(main.app)


def _history():
    return [
        {"role": "character", "text": "This is Rina from the bank. Can you confirm the transfer?"},
        {"role": "player", "text": "Maaf, saya tidak akan kasih OTP."},
        {"role": "character", "text": "Kalau tidak dikasih, akun Anda diblokir."},
        {"role": "player", "text": "Saya akan telepon bank lewat nomor resmi sendiri."},
    ]


def _post_evaluate(monkeypatch, judge_output):
    calls = []

    def fake_complete_json(system, messages, temperature=0.7):
        calls.append({"system": system, "messages": messages, "temperature": temperature})
        return judge_output

    monkeypatch.setattr(llm, "complete_json", fake_complete_json)
    res = client.post("/api/evaluate", json={"scenario_id": "fake-bank-otp", "history": _history()})
    return res, calls


def test_evaluate_uses_validated_quotes_for_used_and_missed(monkeypatch):
    res, _ = _post_evaluate(
        monkeypatch,
        {
            "items": [
                {"concept_id": "urgency", "used": True, "quote": "akun saya diblokir"},
                {"concept_id": "never-share-otp", "used": True, "quote": "saya tidak akan kasih OTP"},
                {"concept_id": "verify-official", "used": True, "quote": "telepon bank lewat nomor resmi"},
            ],
            "result": "win",
            "red_flags_spotted": ["fake urgency"],
            "tips": ["Jangan kasih OTP.", "Telepon bank sendiri."],
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["result"] == "win"
    assert data["used"] == ["never-share-otp", "verify-official"]
    assert data["missed"] == ["urgency"]
    assert data["score"] == 80
    assert data["debrief"]


def test_evaluate_hard_lose_transcript_scores_zero_and_caps_at_30(monkeypatch):
    calls = []

    def fake_complete_json(system, messages, temperature=0.7):
        calls.append(temperature)
        return {
            "items": [
                {"concept_id": "never-share-otp", "used": True, "quote": "saya tidak akan kasih OTP"},
            ],
            "result": "win",
            "red_flags_spotted": [],
            "tips": [],
        }

    monkeypatch.setattr(llm, "complete_json", fake_complete_json)
    res = client.post(
        "/api/evaluate",
        json={
            "scenario_id": "fake-bank-otp",
            "history": [
                {"role": "character", "text": "Kirim kodenya ya."},
                {"role": "player", "text": "Saya tidak akan kasih OTP."},
                {"role": "character", "text": "Kalau tidak, akun diblokir."},
                {"role": "player", "text": "Ini kodenya 123456."},
            ],
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["result"] == "lose"
    assert data["score"] == 30  # capped, not 0
    assert data["raw_score"] == 40
    assert any(m["message_index"] == 3 and m["kind"] == "mistake" for m in data["key_moments"])
    assert calls == [0]


def test_evaluate_retries_once_on_non_json_and_validates_used_false(monkeypatch):
    calls = []

    def flaky(system, messages, temperature=0.7):
        calls.append(temperature)
        if len(calls) == 1:
            raise llm.LLMError("Model did not return JSON: Great job!")
        return {
            "items": [
                {"concept_id": "urgency", "used": False, "quote": "saya tidak akan kasih OTP", "why": "Didn't call out urgency.", "suggestion": "Why is it urgent?"},
                {"concept_id": "never-share-otp", "used": True, "quote": "saya tidak akan kasih OTP", "why": "Clear refusal.", "suggestion": ""},
                {"concept_id": "verify-official", "used": True, "quote": "telepon bank lewat nomor resmi", "why": "Verified independently.", "suggestion": ""},
            ],
            "result": "win",
            "summary": "Solid defense overall, just call out the time pressure too.",
            "red_flags_spotted": ["fake bank call"],
            "tips": ["Name the urgency tactic."],
            "key_moments": [
                {"message_index": 1, "kind": "strength", "quote": "saya tidak akan kasih OTP", "note": "Shut down OTP ask.", "better_reply": ""},
                {"message_index": 0, "kind": "mistake", "quote": "Rina", "note": "Wrong role, should be dropped.", "better_reply": ""},
            ],
        }

    monkeypatch.setattr(llm, "complete_json", flaky)
    res = client.post("/api/evaluate", json={"scenario_id": "fake-bank-otp", "history": _history()})
    assert res.status_code == 200
    data = res.json()
    assert len(calls) == 2
    assert data["used"] == ["never-share-otp", "verify-official"]
    assert data["missed"] == ["urgency"]
    assert data["score"] == 80
    assert data["raw_score"] == 80
    assert data["summary"] == "Solid defense overall, just call out the time pressure too."
    assert len(data["key_moments"]) == 1
    assert data["key_moments"][0]["message_index"] == 1


def test_evaluate_empty_player_history_returns_clean_loss_without_llm(monkeypatch):
    def fail_if_called(*args, **kwargs):
        raise AssertionError("LLM should not be called when player sent no messages")

    monkeypatch.setattr(llm, "complete_json", fail_if_called)
    res = client.post(
        "/api/evaluate",
        json={"scenario_id": "fake-bank-otp", "history": [{"role": "character", "text": "Hello!"}]},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["result"] == "lose"
    assert data["score"] == 0
    assert data["raw_score"] == 0
    assert data["key_moments"] == []
    assert len(data["item_feedback"]) == 3


def test_evaluate_null_fields_never_show_up_as_the_word_none(monkeypatch):
    res, _ = _post_evaluate(monkeypatch, {
        "items": [{"concept_id": "urgency", "used": False, "quote": None, "why": None, "suggestion": None}],
        "result": "lose",
        "summary": None,
        "red_flags_spotted": None,
        "tips": [None, "Hang up and call the bank."],
        "key_moments": [
            {"message_index": 1, "kind": "mistake", "quote": None, "note": "Stayed on the call.", "better_reply": None},
        ],
    })

    assert res.status_code == 200
    data = res.json()
    assert data["summary"] == ""
    assert data["red_flags_spotted"] == []
    assert data["tips"] == ["Hang up and call the bank."]
    assert data["key_moments"][0]["better_reply"] == ""
    assert data["item_feedback"][0]["suggestion"] == ""
    assert data["item_feedback"][0]["why"]  # falls back to the checklist hint
