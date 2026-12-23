import your_code as m
from tiny_text import CAPITALS


def test_rome():
    """Rome and Lisbon get their own countries"""
    for city, country in (("rome", "italy"), ("lisbon", "portugal"), ("paris", "france")):
        got = m.guess(CAPITALS, f"{city} is the capital of")
        assert got == country, f"{city} is the capital of ... {got!r}. The text says {country}. How many of the words before the gap does your code look at?"


def test_shorter():
    """If the whole start was never seen, a shorter part of it is used"""
    got = m.guess(CAPITALS, "i love rome")
    assert got == "is", f"'i love rome' isn't in the text, but 'rome' is, and 'is' follows it. Got: {got!r}"


def test_invents():
    """For Madrid it still answers, and the answer is false"""
    got = m.guess(CAPITALS, "madrid is the capital of")
    assert got == "france", f"'is the capital of' is in the text, most often before 'france'. Got: {got!r}"


def test_longest_first():
    """A long match beats a more common short one"""
    got = m.guess("x b c . a b d . x b c", "a b")
    assert got == "d", f"'a b' occurs once, before 'd'. Got: {got!r}"


def test_nothing():
    """If no part was ever seen, there is no guess"""
    assert m.guess(CAPITALS, "zebra") is None
    assert m.guess(CAPITALS, "") is None
