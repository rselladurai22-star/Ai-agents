import your_code as m


def test_parts():
    """Every part is as full as it can be"""
    got = m.split_report("aa bb cc dd ee", 5, len)
    assert got == ["aa bb", "cc dd", "ee"], f"Here every character is a token. Got: {got!r}"


def test_count():
    """The limit is measured with the function it is given"""
    got = m.split_report("a bb ccc dddd", 2, lambda t: len(t.split()))
    assert got == ["a bb", "ccc dddd"], f"Got: {got!r}"


def test_long_word():
    """A word that is over the limit stands alone, and nothing is lost"""
    got = m.split_report("a extraordinary b", 5, len)
    assert got == ["a", "extraordinary", "b"], f"Got: {got!r}"
    assert m.split_report("extraordinary", 5, len) == ["extraordinary"]


def test_empty():
    """An empty report has no parts"""
    assert m.split_report("", 5, len) == [], f"Got: {m.split_report('', 5, len)!r}"
