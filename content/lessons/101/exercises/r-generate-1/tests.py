def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import your_code as m


def _is(ideas, known, new, different, why=""):
    got = m.check_ideas(ideas, known)
    assert isinstance(got, dict) and set(got) == {"new", "different"} and near(got["new"], new) and near(got["different"], different), f"{why} Expected new {new} and different {different}. Got: {got!r}"


def test_new():
    """It counts how many ideas aren't copies"""
    _is(["a", "b", "c", "d"], ["a"], 0.75, 1)


def test_same():
    """It notices when the same idea comes again and again"""
    _is(["x", "x", "x", "y"], [], 1, 0.5, "Two different ideas among four.")


def test_spelling():
    """Capitals and extra spaces don't make an idea new"""
    _is(["Red  Fox ", "RED FOX"], ["red fox"], 0, 0.5)


def test_nothing():
    """No ideas: both are 0"""
    _is([], ["a"], 0, 0)
