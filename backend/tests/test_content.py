import re

import content
import scoring


NEGOTIATION_IDS = ("marketplace-laptop", "freelance-rate", "salary-raise")


def test_negotiation_scenarios_use_judge_timeout_and_no_regex():
    for scenario_id in NEGOTIATION_IDS:
        s = content.get_scenario(scenario_id)
        assert s is not None, scenario_id
        assert s["category_id"] == "negotiation"
        assert s.get("timeout_result") == "judge"
        assert s.get("lose_patterns") == []
        assert s.get("min_turns") == 3


def test_scam_defense_scenarios_keep_default_timeout():
    for scenario_id in ("fake-bank-otp", "fake-courier-apk", "fake-job-offer"):
        s = content.get_scenario(scenario_id)
        assert s.get("timeout_result", "win") == "win"


def test_bank_scenario_shows_the_otp_the_player_must_protect():
    s = content.get_scenario("fake-bank-otp")
    sms = content.public_scenario(s)["sms"]
    code = re.search(r"\b\d{6}\b", sms["text"]).group(0)
    for typed in (code, f"it's {code[:3]} {code[3:]}", "-".join(code)):
        assert scoring.hard_lose(s, [typed]), typed
    assert not scoring.hard_lose(s, ["Call me on 0812 3456 789", "I got an SMS but I won't read it to you."])
    pat = re.compile(sms["trigger_pattern"], re.I)
    assert not pat.search(s["opening_message"])
    assert pat.search("Please read me the 6-digit OTP code we just sent.")
    assert pat.search("Boleh sebutkan kode verifikasi yang masuk?")


def test_deepfake_otp_loses_only_on_the_code_from_the_sms():
    asks = {
        "cloned-family-call": "Please just read me the 6-digit code they sent you",
        "deepfake-ceo-video": "Bro, tinggal sebutin kode yang masuk ke HP lu",
    }
    for scenario_id, ask in asks.items():
        s = content.get_scenario(scenario_id)
        sms = content.public_scenario(s)["sms"]
        code = re.search(r"\b\d{6}\b", sms["text"]).group(0)
        assert code == "482913"  # the same code for every player and every level
        for typed in (code, f"it's {code[:3]} {code[3:]}", "-".join(code), f"OTP{code}"):
            assert scoring.hard_lose(s, [typed]), typed
        for typed in ("123456", "You were born on 120599, right?", "Not sending Rp1.500.000", f"9{code}"):
            assert not scoring.hard_lose(s, [typed]), typed
        pat = re.compile(sms["trigger_pattern"], re.I)
        assert pat.search(ask)
        assert not pat.search(s["opening_message"])
        assert not pat.search("What family code word?")
    assert "sms" not in content.public_scenario(content.get_scenario("viral-voice-hoax"))  # Dewi never asks for one


def test_negotiation_lose_conditions_state_thresholds():
    assert "Rp4.500.000" in " ".join(content.get_scenario("marketplace-laptop")["lose_conditions"])
    assert "Rp2.500.000" in " ".join(content.get_scenario("freelance-rate")["lose_conditions"])


def test_public_scenario_hides_timeout_result():
    s = content.get_scenario("marketplace-laptop")
    assert "timeout_result" not in content.public_scenario(s)
    assert "min_turns" not in content.public_scenario(s)


def test_deepfake_verification_scenarios_are_valid_and_live():
    cats = {c["id"]: c for c in content.get_categories()}
    assert cats["deepfake-verification"]["status"] == "live"
    pb = content.get_playbook("deepfake-verification")
    assert pb and len(pb["concepts"]) == 6
    assert all(src["url"].startswith("https://") and "TODO" not in src["url"] for src in pb["sources"])
    ids = {c["id"] for c in pb["concepts"]}
    scenarios = content.list_scenarios("deepfake-verification")
    assert [s["level"] for s in scenarios] == [1, 2, 3]
    for s in scenarios:
        assert s["category_id"] == "deepfake-verification"
        assert s.get("timeout_result") == "judge"
        assert s.get("min_turns") == 3
        assert sum(i["points"] for i in s["checklist"]) == 100
        assert all(i["concept_id"] in ids for i in s["checklist"])
        pub = content.public_scenario(s)
        assert "hidden_goal" not in pub["character"]
        assert "debrief" not in pub
        media = pub.get("video_clip") or pub.get("voice_clip")
        assert media and media["label"] and media["transcript"]
        assert media["src"].startswith(("/audio/", "/video/"))
