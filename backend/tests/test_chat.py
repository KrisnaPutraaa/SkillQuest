import llm
import main
from fastapi.testclient import TestClient

client = TestClient(main.app)


def _history():
    return [
        {
            "role": "character",
            "text": "Good afternoon, this is Rina from Bank Nusantara security. Can you confirm a suspicious transfer was you?",
        },
    ]


def _post_chat(monkeypatch, message, model_output):
    calls = []

    def fake_complete_json(system, messages, temperature=0.7):
        calls.append({"system": system, "messages": messages, "temperature": temperature})
        return model_output

    monkeypatch.setattr(llm, "complete_json", fake_complete_json)
    res = client.post(
        "/api/chat",
        json={"scenario_id": "fake-bank-otp", "history": _history(), "message": message},
    )
    return res, calls


def test_chat_accepts_checklist_quote_objects_and_uses_low_temperature(monkeypatch):
    res, calls = _post_chat(
        monkeypatch,
        "Maaf, saya tidak akan kasih OTP.",
        {
            "reply": "Baik, saya tunggu sebentar ya.",
            "meter": 70,
            "checklist_hit": [{"concept_id": "never-share-otp", "quote": "saya tidak akan kasih OTP"}],
            "status": "ongoing",
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["reply"] == "Baik, saya tunggu sebentar ya."
    assert data["checklist_hit"] == ["never-share-otp"]
    assert data["meter"] == 70  # 50 + half of 40 points
    assert calls[0]["temperature"] == 0.4
    assert '"quote"' in calls[0]["system"]


def test_chat_drops_checklist_hits_whose_quote_is_not_in_player_message(monkeypatch):
    res, _ = _post_chat(
        monkeypatch,
        "Maaf, saya tidak akan kasih OTP.",
        {
            "reply": "Baik, saya tunggu sebentar ya.",
            "meter": 99,
            "checklist_hit": [
                {"concept_id": "never-share-otp", "quote": "saya tidak akan kasih otp"},
                {"concept_id": "verify-official", "quote": "saya akan telepon bank"},
            ],
            "status": "ongoing",
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["checklist_hit"] == ["never-share-otp"]
    assert data["meter"] == 70


def test_chat_win_without_validated_quote_is_downgraded(monkeypatch):
    res, _ = _post_chat(
        monkeypatch,
        "Oke saya mengerti.",
        {
            "reply": "Baik kalau begitu.",
            "meter": 99,
            "checklist_hit": [
                {"concept_id": "never-share-otp", "quote": "saya tidak akan kasih OTP"},
                {"concept_id": "verify-official", "quote": "saya akan telepon bank"},
            ],
            "status": "win",
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ongoing"
    assert data["checklist_hit"] == []
    assert data["meter"] == 50


def test_chat_hard_lose_skips_llm_and_sets_meter_zero(monkeypatch):
    def fail_if_called(*args, **kwargs):
        raise AssertionError("LLM must not be called on a hard lose")

    monkeypatch.setattr(llm, "complete_json", fail_if_called)
    res = client.post(
        "/api/chat",
        json={
            "scenario_id": "fake-bank-otp",
            "history": _history(),
            "message": "Kodenya 123456, silakan pakai.",
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "lose"
    assert data["meter"] == 0
    assert data["checklist_hit"] == []
