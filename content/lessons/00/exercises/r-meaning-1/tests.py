import your_code as m

NEWS = {"storm": [0.9, 0.1], "cup": [0.0, 1.0], "gale": [1.8, 0.3], "final": [0.1, 3.0]}


def _pairs(*args):
    got = m.duplicates(*args)
    assert isinstance(got, list), f"Return a list. Got: {got!r}"
    return [tuple(p) for p in got]


def test_pairs():
    """Each pair is found once, whatever the lengths"""
    got = _pairs(NEWS, 0.95)
    assert got == [("storm", "gale"), ("cup", "final")], f"Got: {got}"


def test_minimum():
    """A lower minimum finds more"""
    got = _pairs({"a": [1, 0], "b": [1, 1]}, 0.7)
    assert got == [("a", "b")], f"Their similarity is about 0.71. Got: {got}"
    assert _pairs({"a": [1, 0], "b": [1, 1]}, 0.75) == []


def test_zeros():
    """An article of only zeros matches nothing, and doesn't crash"""
    got = _pairs({"empty": [0, 0], "a": [1, 0], "b": [2, 0]}, 0.5)
    assert got == [("a", "b")], f"Got: {got}"
