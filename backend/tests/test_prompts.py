import content
import prompts


def _load():
    scenario = content.get_scenario("fake-bank-otp")
    playbook = content.get_playbook("scam-defense")
    return scenario, playbook


def test_character_prompt_keeps_role_and_chat_style():
    scenario, playbook = _load()
    system = prompts.character_system(scenario, playbook, "Safety")

    assert scenario["character"]["name"] in system
    assert scenario["character"]["hidden_goal"] in system
    for tactic in scenario["character"]["tactics"]:
        assert tactic in system
    for item in scenario["checklist"]:
        assert item["concept_id"] in system

    lowered = system.lower()
    assert "reply in english only" in lowered
    assert "never break character" in lowered
    assert "1 to 3 short sentences" in lowered
    assert "word-for-word" in lowered


def test_character_prompt_includes_win_and_lose_conditions():
    scenario, playbook = _load()
    system = prompts.character_system(scenario, playbook, "Safety")

    for condition in scenario["win_conditions"] + scenario["lose_conditions"]:
        assert condition in system


def test_character_prompt_puts_scoreboard_first_with_example():
    scenario, playbook = _load()
    system = prompts.character_system(scenario, playbook, "Safety")

    assert system.index("THE PLAYER'S SCOREBOARD") < system.index("WHO YOU ARE")
    assert "EXAMPLE (format only" in system

    negotiation = content.get_scenario("marketplace-laptop")
    negotiation_prompt = prompts.character_system(negotiation, content.get_playbook("negotiation"), "Deal")
    assert "anchor-first" in negotiation_prompt
    assert "anchor-first" not in system


def test_character_prompt_asks_for_quote_objects_and_cumulative_hits():
    scenario, playbook = _load()
    system = prompts.character_system(scenario, playbook, "Safety")
    lowered = system.lower()

    assert '"concept_id"' in system
    assert '"quote"' in system
    assert '"checklist_hit"' in system
    assert "never drop" in lowered


def test_negotiation_prompt_includes_wrap_up_rule():
    scenario = content.get_scenario("marketplace-laptop")
    playbook = content.get_playbook("negotiation")
    system = prompts.character_system(scenario, playbook, "Deal").lower()

    assert "negotiation" in system
    assert "wrap up" in system

    scam, scam_playbook = _load()
    assert "wrap up" not in prompts.character_system(scam, scam_playbook, "Safety").lower()


def test_judge_prompt_requires_quotes_for_every_item():
    scenario, playbook = _load()
    system = prompts.judge_system(scenario, playbook)

    assert "word-for-word" in system.lower()
    assert "all feedback text in english only" in system.lower()
    assert '"key_moments"' in system
    assert '"summary"' in system
    for item in scenario["checklist"]:
        assert item["concept_id"] in system


def test_transcript_numbers_every_turn():
    history = [
        {"role": "character", "text": "Hello"},
        {"role": "player", "text": "Hi there"},
    ]
    assert prompts.transcript(history, "Rina") == "[0] RINA: Hello\n[1] PLAYER: Hi there"


def test_prompts_name_the_players_language_and_repeat_it_last():
    scenario = content.get_scenario("nosy-family-dinner")
    playbook = content.get_playbook("boundary-setting")
    for language in ("English", "Indonesian"):
        for system in (
            prompts.character_system(scenario, playbook, "Respect", language=language),
            prompts.judge_system(scenario, playbook, language),
        ):
            assert f"in {language} only" in system
            assert system.endswith(f"must be written in {language}.")
