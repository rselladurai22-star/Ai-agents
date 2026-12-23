import your_code as m
from words_map import WORDS


def _pairs(got):
    assert isinstance(got, list), f"Return a list. Got: {got!r}"
    return [tuple(x) for x in got]


def test_two():
    """The two closest words, with their similarity"""
    got = _pairs(m.neighbours("cat", WORDS, 2))
    assert got == [("kitten", 0.99), ("dog", 0.97)], f"Got: {got}"


def test_itself():
    """The word itself is never in the list"""
    got = _pairs(m.neighbours("train", WORDS, 100))
    assert len(got) == len(WORDS) - 1 and "train" not in dict(got), f"Got: {got}"


def test_order():
    """The list goes from most to least similar"""
    values = [s for _, s in _pairs(m.neighbours("pizza", WORDS, 100))]
    assert values == sorted(values, reverse=True), f"Got: {values}"
