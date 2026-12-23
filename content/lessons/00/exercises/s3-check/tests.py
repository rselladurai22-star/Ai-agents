import your_code as m


def _from(words):
    left = list(words)
    return lambda text: left.pop(0) if left else None


def test_stop():
    """It stops after a full stop, and keeps it"""
    got = m.write(_from(["cat", "sat", ".", "the"]), "the")
    assert got == "the cat sat .", f"Got: {got!r}"


def test_everything():
    """Each time, the model gets everything written so far"""
    seen = []
    m.write(lambda text: seen.append(text) or ["b", "c", None][len(seen) - 1], "a")
    assert seen == ["a", "a b", "a b c"], f"The model was given: {seen}"


def test_none():
    """It stops when the model has no next word"""
    got = m.write(_from([]), "zebra")
    assert got == "zebra", f"Got: {got!r}"


def test_limit():
    """A model that never stops is stopped"""
    got = m.write(lambda text: "very" if len(text) < 5000 else None, "very", limit=3)
    assert got == "very very very very", f"Expected the start and 3 more words. Got: {str(got)[:60]!r}"
