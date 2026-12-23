import your_code as m


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

SOUP = {"good": 2, "salty": 1, "strange": 0}


def _is(got, *expected):
    assert isinstance(got, dict) and list(got) == list(SOUP), f"Return a dictionary with the same words. Got: {got!r}"
    assert all(near(a, b) for a, b in zip(got.values(), expected)), f"Expected about {expected}. Got: {got}"


def test_shares():
    """Scores 2, 1 and 0 become 67%, 24% and 9%"""
    _is(m.shares(SOUP), 0.665, 0.245, 0.090)


def test_cool():
    """A low temperature favours the best word"""
    _is(m.shares(SOUP, 0.5), 0.867, 0.117, 0.016)


def test_warm():
    """A high temperature makes the shares more equal"""
    _is(m.shares(SOUP, 2), 0.506, 0.307, 0.186)


def test_pick():
    """The random number decides the word"""
    options = {"a": 0.5, "b": 0.3, "c": 0.2}
    got = [m.pick(options, r) for r in (0, 0.49, 0.51, 0.79, 0.81)]
    assert got == ["a", "a", "b", "b", "c"], f"For 0, 0.49, 0.51, 0.79 and 0.81, got: {got}"


def test_edge():
    """It always chooses something, even if the shares add up to a little less than 1"""
    got = m.pick({"a": 0.5, "b": 0.4999999}, 0.99999999)
    assert got == "b", f"Got: {got!r}"
