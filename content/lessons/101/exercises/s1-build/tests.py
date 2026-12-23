import your_code as m
from gym import DEFAULT, QUESTIONS, RULES

ZOO = [(["lion", "tiger"], "Big cats: gate 2."), (["map"], "Maps are at the entrance."), (["hi"], "Hi!")]


def test_words():
    """Words come without signs and in small letters"""
    got = m.words_of("When do you OPEN?")
    assert list(got or []) == ["when", "do", "you", "open"], f"Got: {got!r}"


def test_rule():
    """A message gets the answer of the rule that has one of its words"""
    got = m.reply("Where is the tiger?", ZOO, "?")
    assert got == "Big cats: gate 2.", f"'tiger' is a word of the first rule. Got: {got!r}"


def test_capitals():
    """Capitals and signs make no difference"""
    got = m.reply("MAP!", ZOO, "?")
    assert got == "Maps are at the entrance.", f"Got: {got!r}"


def test_first():
    """When two rules fit, the first one wins"""
    got = m.reply("hi, is there a map with the lion on it?", ZOO, "?")
    assert got == "Big cats: gate 2.", f"All three rules fit, and the lion rule is the first in the list. Got: {got!r}"


def test_whole_words():
    """Only whole words count"""
    got = m.reply("Which way out?", ZOO, "?")
    assert got == "?", f"'which' has the letters h and i in it, but the word 'hi' isn't there. Got: {got!r}"


def test_default():
    """When no rule fits, the default is given"""
    got = m.reply("Is it raining?", ZOO, "Ask a person.")
    assert got == "Ask a person.", f"Got: {got!r}"


def test_score():
    """The score is the share of right answers"""
    asked = [("tiger?", 0), ("a map please", 1), ("Any elephants?", None), ("Do you have a plan of the zoo?", 1)]
    got = m.score(asked, ZOO, "?")
    assert got == 0.75, f"Three of these four get the right answer. 'plan' isn't in any rule. Got: {got!r}"


def test_gym():
    """On the ten questions of the gym, it is right six times"""
    got = m.reply("Can I cancel?"), m.reply("Is it raining?")
    assert got == (RULES[2][1], DEFAULT), f"Without rules in the call, those of the gym count. Got: {got}"
    got = m.score(QUESTIONS)
    assert got == 0.6, f"Got: {got!r}"
