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
    assert calls == [0]
