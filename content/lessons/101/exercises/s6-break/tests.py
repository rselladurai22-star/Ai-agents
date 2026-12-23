def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import your_code as m


def _rows(**groups):
    return [(name, True) for name, (good, bad) in groups.items() for _ in range(good)] + [(name, False) for name, (good, bad) in groups.items() for _ in range(bad)]


def test_groups():
    """Each group gets its own share"""
    got = m.by_group(m.MODEL)
    assert isinstance(got, dict) and set(got) == {"english", "polish"} and near(got["english"], 88 / 90) and near(got["polish"], 0.1), f"Got: {got!r}"


def test_refused():
    """The model isn't released, because Polish customers would be worse off"""
    got = m.release(m.RULES, m.MODEL)
    assert got is False, f"Of the Polish messages, 80% were right before and 10% would be right after. Got: {got!r}"


def test_good():
    """A version that is better for everyone is released"""
    got = m.release(m.RULES, _rows(english=(85, 5), polish=(9, 1)))
    assert got is True, f"Got: {got!r}"


def test_equal_group():
    """A group that stays the same is fine"""
    got = m.release(m.RULES, _rows(english=(85, 5), polish=(8, 2)))
    assert got is True, f"Polish stays at 80%, and English gets better. Got: {got!r}"


def test_other_old():
    """It compares with the old version that it is given"""
    got = m.release(_rows(english=(1, 9), polish=(2, 8)), _rows(english=(3, 7), polish=(2, 8)))
    assert got is True, f"English rises from 10% to 30%, and Polish stays at 20%. Got: {got!r}"
    got = m.release(_rows(english=(10, 0), polish=(9, 1)), _rows(english=(9, 1), polish=(9, 1)))
    assert got is False, f"English falls from 100% to 90%. Got: {got!r}"


def test_not_better():
    """Without a gain, nothing is released"""
    got = m.release(m.RULES, m.RULES)
    assert got is False, f"Got: {got!r}"


def test_missing_and_bad():
    """That also holds for a group that was always wrong before"""
    got = m.release([("english", True), ("english", False), ("dutch", False)], [("english", True)] * 2)
    assert got is False, f"Dutch had 0% before, and nobody tried it with the new version. Got: {got!r}"


def test_missing():
    """A group that wasn't tested can't be called safe"""
    got = m.release(m.RULES, _rows(english=(88, 2)))
    assert got is False, f"The new version was never tried in Polish. Got: {got!r}"
