import your_code as m


def test_several():
    """All the rules that fit are listed, in the order of the rules"""
    got = m.which("how do I stop my order")
    assert got == ["stop", "help", "order"], f"Got: {got!r}"


def test_one():
    """One rule is a list with one name"""
    got = m.which("buy milk")
    assert got == ["order"], f"Got: {got!r}"


def test_none():
    """No rule is an empty list"""
    got = m.which("good morning")
    assert got == [], f"Got: {got!r}"


def test_once():
    """A rule with two of its words is listed once"""
    got = m.which("stop and quit")
    assert got == ["stop"], f"Got: {got!r}"


def test_other_rules():
    """It works with other rules"""
    got = m.which("good morning", [("greet", ["morning", "hello"]), ("leave", ["bye"])])
    assert got == ["greet"], f"Got: {got!r}"
