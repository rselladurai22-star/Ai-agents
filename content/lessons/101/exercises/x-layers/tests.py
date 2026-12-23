import your_code as m


def _is(picture, *expected):
    got = m.has_line(picture)
    assert got == list(expected), f"Expected {list(expected)}. Got: {got!r}"


def test_one():
    """It names the detector that fired"""
    _is([0, 1, 0, 0, 1, 0, 0, 1, 0], "middle")


def test_two():
    """It names all the detectors that fired"""
    _is([1, 0, 1, 1, 0, 1, 1, 0, 1], "left", "right")


def test_none():
    """No line: an empty list"""
    _is([1, 1, 1, 0, 0, 0, 0, 0, 0])


def test_other_detectors():
    """It works with other detectors"""
    got = m.has_line([1, 1, 0, 0, 0, 0, 0, 0, 1], {"top left": ([1, 0, 0, 0, 0, 0, 0, 0, 0], 0), "centre": ([0, 0, 0, 0, 1, 0, 0, 0, 0], 0)})
    assert got == ["top left"], f"Got: {got!r}"
