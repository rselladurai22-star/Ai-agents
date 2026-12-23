import your_code as m


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by


def _is(got, **expected):
    assert isinstance(got, dict) and set(got) == set(expected), f"Return every word with its share. Got: {got!r}"
    assert all(near(got[w], s) for w, s in expected.items()), f"Expected about {expected}. Got: {got}"


def test_still():
    """Ordinary scores give the same shares as before"""
    _is(m.shares({"good": 2, "salty": 1, "strange": 0}), good=0.665, salty=0.245, strange=0.090)
    _is(m.shares({"good": 2, "salty": 1}, 0.5), good=0.881, salty=0.119)


def test_large():
    """Scores of 2000 and 1999 don't crash"""
    _is(m.shares({"good": 2000, "salty": 1999}), good=0.731, salty=0.269)


def test_small():
    """Scores far below zero don't crash either"""
    _is(m.shares({"good": -2000, "salty": -2001}), good=0.731, salty=0.269)


def test_zero():
    """At temperature 0, the word with the highest score gets everything"""
    _is(m.shares({"salty": 1, "good": 2, "strange": 0}, 0), good=1, salty=0, strange=0)


def test_near_zero():
    """A temperature just above 0 works too"""
    _is(m.shares({"good": 2, "salty": 1}, 0.001), good=1, salty=0)


def test_tie():
    """With a tie at temperature 0, only the best words get a share"""
    got = m.shares({"a": 2, "b": 2, "c": 1}, 0)
    assert isinstance(got, dict) and near(sum(got.values()), 1) and near(got.get("c"), 0), f"Got: {got}"
