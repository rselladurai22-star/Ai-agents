import your_code as m


def test_most():
    """The most common next page wins"""
    got = m.next_page([["home", "shoes", "basket"], ["home", "shoes"], ["home", "help"]])
    assert got == {"home": "shoes", "shoes": "basket"}, f"Got: {got!r}"


def test_not_across():
    """The end of one visit and the start of the next are not neighbours"""
    got = m.next_page([["a", "b"], ["c", "d"]])
    assert got == {"a": "b", "c": "d"}, f"Got: {got!r}"


def test_tie():
    """A tie goes to the first in the alphabet"""
    got = m.next_page([["a", "z"], ["a", "m"]])
    assert got == {"a": "m"}, f"Got: {got!r}"


def test_empty():
    """Visits with one page teach nothing"""
    assert m.next_page([["home"], []]) == {}
