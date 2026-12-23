import your_code as m
from tiny_text import PETS


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by


def test_train():
    """Every following word is counted"""
    got = m.train("a b a c a b")
    got = {w: dict(after) for w, after in got.items()} if isinstance(got, dict) else got
    assert isinstance(got, dict) and got.get("a") == {"b": 2, "c": 1}, f"In 'a b a c a b', 'a' is followed by 'b' twice and by 'c' once. Got: {got}"
    assert got.get("b") == {"a": 1} and got.get("c") == {"a": 1}, f"Got: {got}"


def test_chances():
    """Counts become shares"""
    got = m.chances({"a": {"b": 3, "c": 1}}, "a")
    assert got and near(got.get("b"), 0.75) and near(got.get("c"), 0.25), f"3 of 4 is 0.75. Got: {got}"


def test_sum():
    """The shares after 'the' add up to 1"""
    got = m.chances(m.train(PETS), "the")
    assert got and near(sum(got.values()), 1), f"Got: {got}"
    assert near(got.get("cat"), 0.25), f"'the' occurs 8 times, twice before 'cat'. Got: {got}"


def test_likely():
    """The most likely word has the largest share"""
    got = m.most_likely({"a": {"b": 1, "c": 5, "d": 2}}, "a")
    assert got == "c", f"Got: {got!r}"


def test_never_seen():
    """A word it never saw gives no chances and no guess"""
    counts = m.train(PETS)
    assert m.chances(counts, "zebra") == {}, f"Got: {m.chances(counts, 'zebra')!r}"
    assert m.most_likely(counts, "zebra") is None, f"Got: {m.most_likely(counts, 'zebra')!r}"
