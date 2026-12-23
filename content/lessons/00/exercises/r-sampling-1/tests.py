import your_code as m


def _agree(*answers):
    got = m.agree(list(answers))
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Return two things: the answer and its share. Got: {got!r}"
    return tuple(got)


def test_most():
    """The most common answer, with its share"""
    assert _agree("42", "42", "41", "42") == ("42", 0.75), f"Got: {_agree('42', '42', '41', '42')}"


def test_same():
    """Capitals and spaces don't make a different answer"""
    assert _agree("Yes", "yes ", "no") [0] == "yes", f"Got: {_agree('Yes', 'yes ', 'no')}"


def test_tie():
    """A tie at the top is no answer"""
    assert _agree("a", "b", "a", "b", "c") == (None, 0.4), f"Got: {_agree('a', 'b', 'a', 'b', 'c')}"


def test_empty():
    """No answers give no answer"""
    assert _agree() == (None, 0)


def test_all():
    """Full agreement gives 1"""
    assert _agree("x", "x") == ("x", 1)
