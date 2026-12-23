import your_code as m
from words_map import WORDS

W = {"red": [1, 0], "blue": [0, 1], "pink": [0.8, 0.2]}


def test_average():
    """The meaning of a text is the average of its known words"""
    got = m.meaning_of("red and blue", W)
    assert got and [round(x, 3) for x in got] == [0.5, 0.5], f"[1, 0] and [0, 1] average to [0.5, 0.5]. Got: {got!r}"


def test_signs():
    """Capitals and signs don't hide a word"""
    got = m.meaning_of("Red, BLUE?", W)
    assert got and [round(x, 3) for x in got] == [0.5, 0.5], f"Got: {got!r}"


def test_unknown():
    """With no known word there is no meaning"""
    assert m.meaning_of("green?", W) is None, f"Got: {m.meaning_of('green?', W)!r}"


def test_answer():
    """Different words with a similar meaning find the right answer"""
    got = [m.answer(q, m.FAQ, WORDS) for q in ("Is a kitten allowed?", "Do you have PIZZA?", "Which way from the airport?")]
    assert got == list(m.FAQ.values()), f"Got: {got}"


def test_no_answer():
    """If it understands nothing, it says None"""
    assert m.answer("What time is it?", m.FAQ, WORDS) is None
    assert m.answer("Is there soup?", {}, WORDS) is None, "The FAQ is empty here."


def test_strange_faq():
    """An FAQ question with no known words is skipped"""
    got = m.answer("red", {"What?": "no", "Is it pink?": "yes"}, W)
    assert got == "yes", f"Got: {got!r}"
