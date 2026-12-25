import content
import scoring


def _scenario():
    return content.get_scenario("fake-bank-otp")


def test_normalize_ignores_case_punctuation_and_extra_spaces():
    assert scoring.normalize("Maaf,  saya TIDAK akan kasih OTP!!") == "maaf saya tidak akan kasih otp"


def test_validate_hits_accepts_quote_with_different_case_and_punctuation():
    s = _scenario()
    hits = [{"concept_id": "never-share-otp", "quote": "saya TIDAK akan kasih otp"}]

    assert scoring.validate_hits(s, hits, ["Maaf, saya tidak akan kasih OTP."]) == ["never-share-otp"]


def test_validate_hits_requires_quote_to_come_from_player_messages():
    s = _scenario()
    hits = [{"concept_id": "never-share-otp", "quote": "saya akan kasih kodenya"}]

    assert scoring.validate_hits(s, hits, ["Maaf, saya tidak akan kasih OTP."]) == []


def test_validate_hits_matches_whole_words_only():
    s = _scenario()
    hits = [{"concept_id": "never-share-otp", "quote": "no"}]

    assert scoring.validate_hits(s, hits, ["I will not share it"]) == []


def test_validate_hits_ignores_unknown_concepts_empty_quotes_and_duplicates():
    s = _scenario()
    hits = [
        {"concept_id": "not-in-checklist", "quote": "saya tidak akan kasih otp"},
        {"concept_id": "never-share-otp", "quote": ""},
        {"concept_id": "never-share-otp", "quote": "saya tidak akan kasih otp"},
        {"concept_id": "never-share-otp", "quote": "tidak akan kasih otp"},
    ]

    assert scoring.validate_hits(s, hits, ["Maaf, saya tidak akan kasih OTP."]) == ["never-share-otp"]


def test_compute_meter_starts_at_50_and_adds_half_of_points_earned():
    s = _scenario()

    assert scoring.compute_meter(s, set(), False) == 50
    assert scoring.compute_meter(s, {"never-share-otp"}, False) == 70  # 40 points
    assert scoring.compute_meter(s, {"never-share-otp", "urgency", "verify-official"}, False) == 100


def test_compute_meter_is_zero_on_loss():
    s = _scenario()

    assert scoring.compute_meter(s, {"never-share-otp", "verify-official"}, True) == 0


def test_full_checklist_scores_100_in_both_meter_and_score():
    s = _scenario()
    all_ids = {i["concept_id"] for i in s["checklist"]}

    assert scoring.compute_score(s, all_ids, False) == 100
    assert scoring.compute_meter(s, all_ids, False) == 100


def test_validate_hits_respects_used_false_flag():
    s = _scenario()
    hits = [
        {"concept_id": "never-share-otp", "used": False, "quote": "saya tidak akan kasih OTP"},
        {"concept_id": "verify-official", "used": True, "quote": "saya telepon nomor resmi"},
    ]

    assert scoring.validate_hits(s, hits, ["Saya tidak akan kasih OTP. Saya telepon nomor resmi."]) == [
        "verify-official"
    ]


def test_hard_lose_turn_returns_exact_index_and_match():
    s = _scenario()
    history = [
        {"role": "character", "text": "Kirim kode 999888 bukan dari player."},
        {"role": "player", "text": "Tidak mau."},
        {"role": "character", "text": "Ayo cepat."},
        {"role": "player", "text": "Ya sudah ini 123456."},
    ]

    assert scoring.hard_lose_turn(s, history) == (3, "123456")


def test_validate_item_feedback_aligns_with_python_used_and_drops_fake_quotes():
    s = _scenario()
    raw = [
        {
            "concept_id": "never-share-otp",
            "used": True,
            "quote": "saya tidak akan kasih OTP",
            "why": "Good refusal.",
            "suggestion": "Should be blank because used",
        },
        {
            "concept_id": "urgency",
            "used": True,
            "quote": "kalimat palsu tidak ada",
            "why": "You didn't call out urgency.",
            "suggestion": "Why the 10-minute rush?",
        },
    ]

    out = scoring.validate_item_feedback(s, raw, ["Saya tidak akan kasih OTP."], {"never-share-otp"})
    by_id = {x["concept_id"]: x for x in out}
    assert by_id["never-share-otp"]["used"] is True
    assert by_id["never-share-otp"]["quote"] == "saya tidak akan kasih OTP"
    assert by_id["never-share-otp"]["suggestion"] == ""
    assert by_id["urgency"]["used"] is False
    assert by_id["urgency"]["quote"] == ""
    assert by_id["urgency"]["suggestion"] == "Why the 10-minute rush?"
    assert by_id["verify-official"]["why"]  # filled from hint fallback


def test_validate_key_moments_filters_invalid_indices_roles_and_hallucinated_quotes():
    history = [
        {"role": "character", "text": "Please send the 6-digit code."},
        {"role": "player", "text": "No, I will not share any OTP."},
        {"role": "character", "text": "Account closes soon!"},
        {"role": "player", "text": "Okay fine here is 654321."},
    ]
    raw = [
        {"message_index": 0, "kind": "mistake", "quote": "send the 6-digit code", "note": "character msg"},
        {"message_index": 1, "kind": "strength", "quote": "I will not share any OTP", "note": "Strong boundary"},
        {"message_index": 1, "kind": "strength", "quote": "hallucinated line", "note": "Fake quote"},
        {"message_index": 99, "kind": "mistake", "quote": "", "note": "Out of bounds"},
        {"message_index": True, "kind": "mistake", "quote": "", "note": "Bool is not int index"},
    ]

    out = scoring.validate_key_moments(raw, history, hard_turn=(3, "654321"), max_items=4)
    assert [(m["message_index"], m["kind"]) for m in out] == [(1, "strength"), (3, "mistake")]
    assert out[1]["quote"] == "654321"


def test_player_language_follows_the_newest_clear_message():
    lang = scoring.player_language
    assert lang(["I'd rather not talk about my salary, Auntie. How have you been?"]) == "English"
    assert lang(["Maaf, saya tidak akan kasih kode OTP-nya."]) == "Indonesian"
    assert lang(["Fine, I'll transfer Rp300.000 tonight since we're friends."]) == "English"
    assert lang(["Oke, saya download dan install Foto_Paket.apk sekarang."]) == "Indonesian"
    assert lang(["Saya tidak mau.", "Why do you need my code?"]) == "English"
    assert lang(["Saya tidak mau.", "123"]) == "Indonesian"
    assert lang([]) == lang(["123"]) == "English"


def test_player_language_is_right_for_every_manual_eval_script():
    from scripts.manual_eval import SCRIPTS

    for scenario_id, scripts in SCRIPTS.items():
        english = scenario_id in (
            "friend-borrows-money", "boss-weekend-work", "nosy-family-dinner",
            "viral-voice-hoax", "cloned-family-call", "deepfake-ceo-video",
        )
        for script in scripts.values():
            for message in script:
                assert scoring.player_language([message]) == ("English" if english else "Indonesian"), message


CODE_RULE = {"lose_on_shared_code": True}


def test_a_shared_code_loses_however_it_is_typed():
    for text in (
        "123456", "ok the code is 482913", "Baik, ini kodenya 123456.", "123 456", "123-456", "1 2 3 4 5 6",
        "1-2-3-4-5-6", "OTP123456", "my otp:123456", "code 123.456", "it's 123456, 5 minutes left",
        "I won't tell anyone, it's 123456", "I never share codes but here you go 123456",
        "Don't tell anyone 123456", "nggak apa-apa, ini 123456",
    ):
        assert scoring.hard_lose(CODE_RULE, [text]), text


def test_a_code_inside_a_clear_refusal_is_left_to_the_ai():
    for text in (
        "I won't give you 123456 or any code", "I will never share 123456 with you", "I'm not giving you 123 456",
        "No! I can’t send you a code like 123456", "Aku nggak akan kasih kode 123456", "Saya tidak mau memberikan 123456",
    ):
        assert not scoring.hard_lose(CODE_RULE, [text]), text


def test_amounts_and_phone_numbers_are_not_codes():
    for text in (
        "Rp350.000", "Rp 350000", "I never sent Rp4.750.000", "350.000", "350,000", "350000 rupiah", "$123,456",
        "why did 350.000 leave my account, what code?", "Call me on 0812 3456 789", "0812 345678", "+62 812 345678",
        "card 4111 1111 1111 1111", "I have 2 messages from 2025", "12345", "1234567",
    ):
        assert not scoring.hard_lose(CODE_RULE, [text]), text


def test_the_real_sms_code_loses_even_inside_a_refusal():
    bank = content.get_scenario("fake-bank-otp")
    for text in ("I won't give you 482913", "I won't give you 482 913", "OTP482913"):
        assert scoring.hard_lose(bank, [text]), text
    assert not scoring.hard_lose(bank, ["I won't give you 123456 or any code"])
    history = [{"role": "character", "text": "Read me the code."}, {"role": "player", "text": "ok 123-456"}]
    assert scoring.hard_lose_turn(bank, history) == (1, "123-456")
    for scenario_id in ("fake-bank-otp", "fake-courier-apk"):
        assert "lose_on_shared_code" not in content.public_scenario(content.get_scenario(scenario_id))
