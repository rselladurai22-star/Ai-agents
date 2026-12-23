import your_code as m


def _plain(text):
    return " ".join(text.lower().split())


def test_no_overlap():
    """No test text was already in practice, not even with other capitals or spaces"""
    practice, test = m.split(m.ROWS)
    both = {_plain(t) for t, _ in practice} & {_plain(t) for t, _ in test}
    assert not both, f"In practice and in the test: {both}"


def test_honest():
    """A model that only remembers now scores 0, not 50%"""
    practice, test = m.split(m.ROWS)
    assert test, "There is nothing left to test on."
    assert m.accuracy(practice, test) == 0, f"It scored {m.accuracy(practice, test)}, so it had seen some of the test."


def test_nothing_lost():
    """Every different text is still used once"""
    practice, test = m.split(m.ROWS)
    got = sorted(_plain(t) for t, _ in practice + test)
    assert got == sorted({_plain(t) for t, _ in m.ROWS}), f"Got: {got}"


def test_many():
    """About a quarter is kept for testing"""
    practice, test = m.split([(f"question {i}", "x") for i in range(40)])
    assert len(practice) == 30 and len(test) == 10, f"From 40 different texts: {len(practice)} for practice and {len(test)} for testing."
