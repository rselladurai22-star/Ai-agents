def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import your_code as m

PRACTICE = [(1, "a"), (2, "b"), (3, "a"), (4, "a")]
UNSEEN = [(5, "a"), (6, "b"), (7, "b"), (8, "b")]


def _compare(learn):
    got = m.compare(learn, list(PRACTICE), list(UNSEEN))
    assert isinstance(got, dict) and set(got) == {"practice", "unseen", "baseline"}, f"Got: {got!r}"
    return got


def _remember(examples):
    known = dict(examples)
    return lambda x: known.get(x, "?")


def test_remember():
    """A model that only remembers is perfect in practice and useless after it"""
    got = _compare(_remember)
    assert got["practice"] == 1 and got["unseen"] == 0, f"Got: {got}"


def test_useful():
    """A useful model gets its real share"""
    got = _compare(lambda examples: lambda x: "b" if x > 5 else "a")
    assert near(got["unseen"], 1) and near(got["practice"], 0.75), f"Got: {got}"


def test_baseline():
    """The baseline always gives the usual answer of the practice examples"""
    got = _compare(_remember)
    assert near(got["baseline"], 0.25), f"In practice, 'a' is the usual answer. It is right for 1 of the 4 unseen ones. Got: {got}"


def test_no_leak():
    """The model never learns from the unseen examples"""
    seen = []
    def learn(examples):
        seen.extend(x for x, _ in examples)
        return lambda x: "a"
    _compare(learn)
    assert set(seen) == {1, 2, 3, 4}, f"It learned from: {sorted(set(seen))}"
