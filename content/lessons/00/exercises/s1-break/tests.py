import your_code as m
from deliveries import TOWN

BOTH = {"memorise": m.memorise, "line": m.line}


def test_winner():
    """The model that learned a pattern wins, not the one that memorised"""
    winner, scores = m.compare(TOWN, BOTH)
    assert winner == "line", f"The winner was {winner!r}, with the scores {scores}. Which deliveries was each model scored on?"


def test_not_shown():
    """A model never sees the deliveries that it is scored on"""
    seen = []
    m.compare(TOWN, {"spy": lambda data: seen.extend(data) or (lambda km: 20)})
    assert seen == TOWN[:6], f"Out of 8 deliveries, build the model from the first 6. It was given {seen}."


def test_scores():
    """The score is the average miss on the last quarter only"""
    _, scores = m.compare(TOWN, BOTH)
    assert abs(scores["memorise"] - 15) < 0.01, f"The last two took 33 and 37 minutes. Saying 20 misses by 13 and 17, so 15 on average. Got: {scores['memorise']!r}"


def test_short():
    """With three deliveries, one is still held back"""
    _, scores = m.compare([(1, 5), (2, 10), (3, 15)], BOTH)
    assert abs(scores["line"]) < 0.01 and abs(scores["memorise"] - 5) < 0.01, f"Got: {scores}"
