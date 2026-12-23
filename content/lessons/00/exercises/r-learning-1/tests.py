import your_code as m

PRACTICE, UNSEEN = [(10, 50), (20, 30)], [(15, 42), (30, 12)]


def _both(*args):
    got = m.beats_average(*args)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Return two numbers. Got: {got!r}"
    return got


def test_model():
    """The model's average miss on the unseen days"""
    got = _both(PRACTICE, UNSEEN, lambda t: 70 - 2 * t)
    assert abs(got[0] - 2) < 0.001, f"It says 40 and 10, and 42 and 12 were sold. Got: {got[0]!r}"


def test_average():
    """The average comes from the practice days only"""
    got = _both(PRACTICE, UNSEEN + [(20, 34)], lambda t: 0)
    assert abs(got[1] - 12) < 0.001, f"The practice average is 40. It misses by 2, 28 and 6, so by 12 on average. Got: {got[1]!r}"


def test_no_cancel():
    """Too high and too low don't cancel out"""
    got = _both([(0, 10)], [(0, 5), (0, 15)], lambda t: 10)
    assert abs(got[0] - 5) < 0.001 and abs(got[1] - 5) < 0.001, f"Got: {got}"
