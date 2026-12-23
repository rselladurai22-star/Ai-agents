import your_code as m

COUNTS = {"the": {"rug": 1, "cat": 4, "dog": 3}}


def _same(got, expected):
    assert isinstance(got, list) and [x[0] for x in got] == [x[0] for x in expected] and all(abs(a[1] - b[1]) < 0.001 for a, b in zip(got, expected)), f"Expected {expected}. Got: {got!r}"


def test_top():
    """The two best words, best first"""
    _same(m.top(COUNTS, "the", 2), [("cat", 0.5), ("dog", 0.375)])


def test_more():
    """Asking for more than there are gives all of them"""
    _same(m.top(COUNTS, "the", 10), [("cat", 0.5), ("dog", 0.375), ("rug", 0.125)])


def test_none():
    """A word it never saw gives an empty list"""
    assert m.top(COUNTS, "zebra", 2) == [], f"Got: {m.top(COUNTS, 'zebra', 2)!r}"
