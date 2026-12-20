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
