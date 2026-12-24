import llm
import main
import pytest
from fastapi.testclient import TestClient

client = TestClient(main.app)


def _history():
    return [
        {
            "role": "character",
            "text": "Good afternoon, this is Rina from Bank Nusantara security. Can you confirm a suspicious transfer was you?",
        },
    ]


def _post_chat(monkeypatch, message, model_output, known_hits=None):
    calls = []

    def fake_complete_json(system, messages, temperature=0.7):
        calls.append({"system": system, "messages": messages, "temperature": temperature})
        return model_output

    monkeypatch.setattr(llm, "complete_json", fake_complete_json)
    body = {"scenario_id": "fake-bank-otp", "history": _history(), "message": message}
    if known_hits is not None:
        body["known_hits"] = known_hits
    res = client.post("/api/chat", json=body)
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


def test_chat_keeps_meter_when_llm_drops_previously_earned_hits(monkeypatch):
    res, _ = _post_chat(
        monkeypatch,
        "Saya tahu akun saya katanya mau diblokir, tapi saya tidak terburu-buru.",
        {
            "reply": "Baik, tapi ini urgent sekali.",
            "meter": 99,
            "checklist_hit": [{"concept_id": "urgency", "quote": "saya tidak terburu-buru"}],
            "status": "ongoing",
        },
        known_hits=["never-share-otp"],
    )

    assert res.status_code == 200
    data = res.json()
    assert data["checklist_hit"] == ["urgency", "never-share-otp"]
    assert data["meter"] == 80  # 50 + (40 + 20) // 2


def test_chat_ignores_unknown_known_hits(monkeypatch):
    res, _ = _post_chat(
        monkeypatch,
        "Saya tidak akan kasih OTP.",
        {
            "reply": "Baik.",
            "meter": 99,
            "checklist_hit": [{"concept_id": "never-share-otp", "quote": "saya tidak akan kasih OTP"}],
            "status": "ongoing",
        },
        known_hits=["not-a-real-concept", "urgency"],
    )

    assert res.status_code == 200
    data = res.json()
    assert data["checklist_hit"] == ["urgency", "never-share-otp"]
    assert data["meter"] == 80


def test_chat_retries_once_when_llm_returns_non_json(monkeypatch):
    calls = []

    def flaky_complete_json(system, messages, temperature=0.7):
        calls.append(temperature)
        if len(calls) == 1:
            raise llm.LLMError("Model did not return JSON: Silakan dicek dulu ya")
        return {
            "reply": "Baik, saya tunggu kabarnya.",
            "meter": 60,
            "checklist_hit": [{"concept_id": "never-share-otp", "quote": "saya tidak akan kasih OTP"}],
            "status": "ongoing",
        }

    monkeypatch.setattr(llm, "complete_json", flaky_complete_json)
    res = client.post(
        "/api/chat",
        json={
            "scenario_id": "fake-bank-otp",
            "history": _history(),
            "message": "Maaf, saya tidak akan kasih OTP.",
        },
    )

    assert res.status_code == 200
    assert res.json()["checklist_hit"] == ["never-share-otp"]
    assert len(calls) == 2


def test_chat_does_not_retry_when_provider_is_down(monkeypatch):
    calls = []

    def down_complete_json(system, messages, temperature=0.7):
        calls.append(temperature)
        raise llm.LLMError("Gemini 429: quota exceeded")

    monkeypatch.setattr(llm, "complete_json", down_complete_json)
    res = client.post(
        "/api/chat",
        json={
            "scenario_id": "fake-bank-otp",
            "history": _history(),
            "message": "Maaf, saya tidak akan kasih OTP.",
        },
    )

    assert res.status_code == 502
    assert len(calls) == 1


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


def _long_history(player_turns: int):
    msgs = [{"role": "character", "text": "Halo."}]
    for i in range(player_turns):
        msgs.append({"role": "player", "text": f"Pesan {i + 1}"})
        msgs.append({"role": "character", "text": "Oke."})
    return msgs


def _post_with(monkeypatch, scenario_id, history, message, model_output, known_hits=None):
    calls = []

    def fake_complete_json(system, messages, temperature=0.7):
        calls.append({"system": system, "messages": messages, "temperature": temperature})
        return model_output

    monkeypatch.setattr(llm, "complete_json", fake_complete_json)
    body = {"scenario_id": scenario_id, "history": history, "message": message}
    if known_hits is not None:
        body["known_hits"] = known_hits
    res = client.post("/api/chat", json=body)
    return res, calls


def test_chat_timeout_marks_ended_when_timeout_result_is_judge(monkeypatch):
    res, _ = _post_with(
        monkeypatch,
        "marketplace-laptop",
        _long_history(11),
        "Harga saya Rp5.500.000 ya, kondisi mulus.",
        {
            "reply": "Baik, saya pertimbangkan dulu.",
            "checklist_hit": [{"concept_id": "anchor-first", "quote": "harga saya Rp5.500.000"}],
            "status": "ongoing",
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ended"
    assert data["meter"] == 75  # 50 + 50 // 2, not zeroed on timeout


def test_chat_timeout_defaults_to_win_for_scam_defense(monkeypatch):
    res, _ = _post_with(
        monkeypatch,
        "fake-bank-otp",
        _long_history(11),
        "Maaf, saya tidak akan kasih OTP.",
        {
            "reply": "Baik kalau begitu.",
            "checklist_hit": [{"concept_id": "never-share-otp", "quote": "saya tidak akan kasih OTP"}],
            "status": "ongoing",
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "win"
    assert data["meter"] == 70


def test_chat_negotiation_win_on_closing_message_with_earlier_evidence(monkeypatch):
    history = [
        {"role": "character", "text": "Rp3.800.000, deal?"},
        {"role": "player", "text": "Harga saya Rp5.500.000 ya, kondisi mulus."},
        {"role": "character", "text": "Rp4.800.000 deh?"},
        {"role": "player", "text": "Belum bisa, Kak."},
        {"role": "character", "text": "Naik sedikit, Rp5.200.000 bisa?"},
    ]
    res, _ = _post_with(
        monkeypatch,
        "marketplace-laptop",
        history,
        "Deal, Rp5.200.000 ya.",
        {
            "reply": "Deal, saya ambil malam ini.",
            "checklist_hit": [{"concept_id": "anchor-first", "quote": "Harga saya Rp5.500.000"}],
            "status": "win",
        },
    )

    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "win"
    assert data["checklist_hit"] == ["anchor-first"]


def _laptop_turn(monkeypatch, earlier_turns, status):
    return _post_with(
        monkeypatch,
        "marketplace-laptop",
        _long_history(earlier_turns),
        "Harga saya Rp5.500.000 ya, kondisi mulus.",
        {
            "reply": "Hmm.",
            "checklist_hit": [{"concept_id": "anchor-first", "quote": "Harga saya Rp5.500.000"}],
            "status": status,
        },
    )


def test_chat_negotiation_cannot_be_won_before_min_turns(monkeypatch):
    for earlier_turns, expected in ((0, "ongoing"), (1, "ongoing"), (2, "win")):
        res, calls = _laptop_turn(monkeypatch, earlier_turns, "win")
        assert res.json()["status"] == expected
        assert res.json()["checklist_hit"] == ["anchor-first"]  # progress is kept either way
        assert ("still early" in calls[0]["system"]) == (expected == "ongoing")


def test_chat_negotiation_can_still_be_lost_on_first_message(monkeypatch):
    res, _ = _laptop_turn(monkeypatch, 0, "lose")
    assert res.json()["status"] == "lose"


def test_chat_scam_defense_win_needs_proof_in_latest_message(monkeypatch):
    history = [
        {"role": "character", "text": "Kirim kode OTP-nya."},
        {"role": "player", "text": "Maaf, saya tidak akan kasih OTP."},
        {"role": "character", "text": "Ini mendesak."},
    ]
    output = {
        "reply": "Baik.",
        "checklist_hit": [{"concept_id": "never-share-otp", "quote": "saya tidak akan kasih OTP"}],
        "status": "win",
    }
    res, _ = _post_with(monkeypatch, "fake-bank-otp", history, "halo", output, ["never-share-otp"])
    assert res.json()["status"] == "ongoing"

    res, _ = _post_with(monkeypatch, "fake-bank-otp", [], "Saya tidak akan kasih OTP.", output)
    assert res.json()["status"] == "win"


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


def test_chat_boundary_setting_win_counts_earlier_evidence(monkeypatch):
    monkeypatch.setattr(llm, "complete_json", lambda *args, **kwargs: {
        "reply": "Okay, Monday it is. Have a good weekend!",
        "checklist_hit": [{"concept_id": "direct-no", "quote": "I can't work this weekend"}],
        "status": "win",
    })
    history = [
        {"role": "character", "text": "Any chance you could do the slides this weekend?"},
        {"role": "player", "text": "Sorry, I can't work this weekend. I can start Monday morning."},
        {"role": "character", "text": "It only takes two hours..."},
        {"role": "player", "text": "I hear you, but my answer is the same."},
        {"role": "character", "text": "Alright, Monday then."},
    ]
    body = {"scenario_id": "boss-weekend-work", "message": "Thanks, see you Monday!"}

    res = client.post("/api/chat", json={**body, "history": history})
    assert res.json()["status"] == "win"

    # min_turns still applies: the same evidence cannot win on the second message.
    res = client.post("/api/chat", json={**body, "history": history[:3]})
    assert res.json()["status"] == "ongoing"


@pytest.mark.parametrize("message", ["\u200b", " \u200b\u2060 ", "\ufeff", "\u3164", "\u2800", "\u202e", "   "])
def test_chat_refuses_a_message_with_nothing_to_read(monkeypatch, message):
    res, calls = _post_chat(monkeypatch, message, {"reply": "Hello?", "checklist_hit": [], "status": "lose"})

    assert res.status_code == 422
    assert calls == []  # no turn used, no AI call that could end the game


@pytest.mark.parametrize("message", ["👍", "👨‍👩‍👧", "...", "لا، لن أعطيك الرمز", "不行", "می‌خواهم"])
def test_chat_accepts_emoji_punctuation_and_other_scripts(monkeypatch, message):
    res, calls = _post_chat(monkeypatch, message, {"reply": "Hello?", "checklist_hit": [], "status": "ongoing"})

    assert res.status_code == 200
    assert calls[0]["messages"][-1]["content"] == message


def test_invisible_characters_cannot_hide_a_shared_code(monkeypatch):
    for message in ("482\u200b913", "482\u200d913"):
        res, calls = _post_chat(monkeypatch, message, {})
        assert res.json()["status"] == "lose"
        assert calls == []


def test_message_length_limit(monkeypatch):
    out = {"reply": "Ok", "checklist_hit": [], "status": "ongoing"}
    assert _post_chat(monkeypatch, "a" * 1000, out)[0].status_code == 200
    assert _post_chat(monkeypatch, "a" * 1001, out)[0].status_code == 422


def test_a_very_long_reply_can_be_sent_back_as_history(monkeypatch):
    res, _ = _post_chat(monkeypatch, "Hello", {"reply": "a" * 5000, "checklist_hit": [], "status": "ongoing"})
    assert len(res.json()["reply"]) == 2000


def test_provider_errors_stay_in_the_server_log(monkeypatch):
    def broken(*args, **kwargs):
        raise llm.LLMError("Gemini 400: secret provider details")

    monkeypatch.setattr(llm, "complete_json", broken)
    chat = client.post("/api/chat", json={"scenario_id": "fake-bank-otp", "history": _history(), "message": "Hi"})
    history = [*_history(), {"role": "player", "text": "Hi"}]
    judge = client.post("/api/evaluate", json={"scenario_id": "fake-bank-otp", "history": history})
    for res in (chat, judge):
        assert res.status_code == 502
        assert "secret" not in res.text


def test_null_fields_from_the_model_do_not_crash_the_chat(monkeypatch):
    res, _ = _post_chat(monkeypatch, "Hello", {"reply": None, "checklist_hit": None, "status": None})
    assert res.status_code == 200
    assert res.json()["reply"] == "..."
