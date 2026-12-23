import random

import your_code as m

MODEL = {"green": ["river", "tea"], "old": ["river", "clock"]}


def test_as_before():
    """Without a list of known names, it works as before"""
    got = m.make(MODEL, lambda options: options[0])
    assert got == "green river", f"Got: {got!r}"


def test_no_copies():
    """It never returns a known name"""
    random.seed(0)
    got = {m.make(MODEL, known=["green tea", "old clock"]) for _ in range(60)}
    assert got <= {"green river", "old river"} and len(got) == 2, f"Got: {got}"


def test_gives_up():
    """When everything is known, it stops and returns None"""
    calls = []
    def choose(options):
        calls.append(1)
        assert len(calls) < 5000, "It never stops. Limit the number of tries."
        return options[0]
    got = m.make({"a": ["b"]}, choose, known=["a b"])
    assert got is None, f"Got: {got!r}"


def test_tries():
    """The number of tries can be set"""
    calls = []
    m.make({"a": ["b"]}, lambda options: calls.append(1) or options[0], known=["a b"], tries=3)
    assert len(calls) == 6, f"Three tries with two choices each. Choices made: {len(calls)}"
