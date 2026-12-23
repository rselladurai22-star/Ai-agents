import your_code as m


def _is(expected, why, *args):
    got = m.worth_it_from(*args)
    assert got == expected, f"{why} Got: {got!r}"


def test_example():
    """The example comes out right"""
    _is(290, "80 ÷ 12 + 3 is 9.67 hours a month, or 580 minutes. By hand, 290 items take that long.", 2, 80, 3, 12)


def test_upkeep():
    """Without any building, the upkeep alone has to pay"""
    _is(60, "2 hours a month are 120 minutes, and an item takes 2.", 2, 0, 2, 12)


def test_longer():
    """The longer it is used, the sooner it pays"""
    _is(100, "100 hours over 10 months are 10 hours a month, or 600 minutes. An item takes 6.", 6, 100, 0, 10)
    _is(50, "Over 20 months it is only half as much.", 6, 100, 0, 20)


def test_round_up():
    """It rounds up, because there are no half items"""
    _is(9, "60 minutes with 7 minutes for each item are 8.6 items.", 7, 0, 1, 1)


def test_nothing():
    """A task that takes no time is never worth it"""
    _is(None, "", 0, 10, 1, 12)
