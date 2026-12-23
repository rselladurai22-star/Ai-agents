import your_code as m


def words(text):
    return len(text.split())


def _notes(*pairs):
    return [{"text": t, "always": a} for t, a in pairs]


def test_always():
    """An old but important note stays"""
    got = m.fit_notes(_notes(("allergy", True), ("a b", False), ("c d", False)), 3, words)
    assert got == ["allergy", "c d"], f"Got: {got!r}"


def test_order():
    """The notes keep their original order"""
    got = m.fit_notes(_notes(("a", False), ("b", True), ("c", False)), 10, words)
    assert got == ["a", "b", "c"], f"Got: {got!r}"


def test_no_gaps():
    """It stops at the first note that doesn't fit"""
    got = m.fit_notes(_notes(("a", False), ("b b b b", False), ("c", False)), 3, words)
    assert got == ["c"], f"Got: {got!r}"


def test_room():
    """The important notes use up room first"""
    got = m.fit_notes(_notes(("x x x", True), ("a", False), ("b", False)), 4, words)
    assert got == ["x x x", "b"], f"Got: {got!r}"


def test_over():
    """Important notes stay even when they are over the limit"""
    got = m.fit_notes(_notes(("x x x", True), ("a", False)), 2, words)
    assert got == ["x x x"], f"Got: {got!r}"
