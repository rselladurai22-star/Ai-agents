import your_code as m
from words_map import WORDS


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by


def test_dot():
    """dot multiplies number by number and adds up"""
    got = m.dot([1, 2, 3], [4, 0, 2])
    assert got == 10, f"1*4 + 2*0 + 3*2 = 10. Got: {got!r}"


def test_same():
    """The same direction gives 1, whatever the length"""
    got = m.similarity([1, 2], [10, 20])
    assert near(got, 1), f"[10, 20] is ten times [1, 2], so it points the same way. Got: {got!r}"


def test_different():
    """Nothing in common gives 0"""
    got = m.similarity([1, 0], [0, 5])
    assert near(got, 0), f"Got: {got!r}"


def test_between():
    """[3, 4] and [4, 3] give 0.96"""
    got = m.similarity([3, 4], [4, 3])
    assert near(got, 0.96), f"dot is 24, and both lengths are 5, so 24 / 25. Got: {got!r}"


def test_closest():
    """The closest word to 'cat' is 'kitten', and to 'train' it is 'airport'"""
    got = [m.closest(w, WORDS) for w in ("cat", "train", "soup")]
    assert got == ["kitten", "airport", "pizza"], f"For cat, train and soup, got: {got}"
