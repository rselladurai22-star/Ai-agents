import your_code as m


def _is(expected, why, *args, **more):
    got = m.needs_attention(*args, **more)
    assert got == expected, f"{why} Got: {got!r}"


def test_fine():
    """Small ups and downs are no reason to worry"""
    _is(None, "No week is more than 0.05 below the start.", [0.90, 0.88, 0.92, 0.87], 0.91)


def test_one_bad():
    """One bad week can be chance"""
    _is(None, "Only week 2 is low.", [0.90, 0.70, 0.90, 0.91], 0.91)


def test_two():
    """Two bad weeks in a row are reported in the second one"""
    _is(6, "Weeks 5 and 6 are both more than 0.05 below 0.91.", [0.91, 0.90, 0.84, 0.90, 0.85, 0.83, 0.80], 0.91)


def test_not_in_a_row():
    """Bad weeks with a good one between them don't add up"""
    _is(None, "", [0.80, 0.91, 0.80, 0.91, 0.80], 0.91)


def test_slow():
    """It compares with the start, so a slow slide is found too"""
    _is(7, "Each week is only a little lower than the one before. Weeks 6 and 7 are more than 0.05 below the start.", [0.89, 0.88, 0.87, 0.86, 0.85, 0.84, 0.83], 0.90)


def test_exact():
    """A drop of exactly the limit is still allowed"""
    _is(None, "0.85 is exactly 0.05 below 0.90.", [0.85, 0.85, 0.85], 0.90)


def test_unchecked():
    """A week in which nobody checked counts as a bad one"""
    _is(3, "Nobody looked in week 2, and week 3 was bad.", [0.90, None, 0.70], 0.90)


def test_settings():
    """Both limits can be changed"""
    _is(1, "", [0.88, 0.90], 0.90, drop=0.01, in_a_row=1)
    _is(6, "Three bad weeks in a row are reported in the third one.", [0.80, 0.80, 0.90, 0.80, 0.80, 0.80], 0.90, in_a_row=3)
