import your_code as m

RULES = [("short", lambda p: len(p) < 5), ("no digit", lambda p: not any(c.isdigit() for c in p)), ("space", lambda p: " " in p)]


def test_good():
    """A good password has no problems"""
    got = m.check_password("abcde1", RULES)
    assert got == {"ok": True, "problems": []}, f"Got: {got!r}"


def test_all():
    """All the problems are named, in the order of the rules"""
    got = m.check_password("a b", RULES)
    assert got == {"ok": False, "problems": ["short", "no digit", "space"]}, f"Got: {got!r}"


def test_one():
    """One problem is enough to refuse it"""
    got = m.check_password("abc de1", RULES)
    assert got == {"ok": False, "problems": ["space"]}, f"Got: {got!r}"


def test_no_rules():
    """Without rules, everything is allowed"""
    got = m.check_password("", [])
    assert got == {"ok": True, "problems": []}, f"Got: {got!r}"
