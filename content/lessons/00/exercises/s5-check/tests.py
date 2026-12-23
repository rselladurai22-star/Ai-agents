import your_code as m
from words_map import PAGES


def test_found():
    """A clear question finds its page"""
    got = [m.best_page(q, PAGES) for q in ([0.9, 0.2, 0.1], [0.1, 0.1, 0.9])]
    assert got == ["How to get your money back", "Change your password"], f"Got: {got}"


def test_not_close():
    """If nothing is close enough, the answer is None"""
    got = m.best_page([0.7, 0.0, 0.7], PAGES)
    assert got is None, f"The best page is only about 0.82 similar, so no page is a safe answer. Got: {got!r}"


def test_minimum():
    """The minimum can be changed, and exactly the minimum is enough"""
    pages = {"a": [3, 4]}
    assert m.best_page([1, 0], pages, 0.5) == "a", "0.6 is more than the minimum of 0.5."
    assert m.best_page([1, 0], pages, 0.7) is None, "0.6 is less than the minimum of 0.7."
    assert m.best_page([5, 0], {"b": [5, 0]}, 1) == "b", "A similarity of 1 is enough for a minimum of 1."


def test_no_pages():
    """With no pages at all, the answer is None"""
    assert m.best_page([1, 0], {}) is None
