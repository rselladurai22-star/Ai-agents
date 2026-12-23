import your_code as m


def _is(got, expected, why):
    assert got == expected, f"{why} Got: {got!r}"


def test_clear():
    """What lies among fruit is fruit"""
    _is(m.nearest(m.FOOD, (7, 6)), "fruit", "The closest three are all fruit.")
    _is(m.nearest(m.FOOD, (2, 7)), "vegetable", "The closest three are all vegetables.")


def test_vote():
    """The three closest vote, and one odd neighbour doesn't decide"""
    data = [((0, 0), "a"), ((1, 0), "b"), ((0, 1), "b"), ((9, 9), "a"), ((9, 8), "a")]
    _is(m.nearest(data, (0, 0)), "b", "The closest is an a, but two of the closest three are b.")


def test_one():
    """With one neighbour, only the closest counts"""
    data = [((0, 0), "a"), ((1, 0), "b"), ((0, 1), "b")]
    _is(m.nearest(data, (0, 0), 1), "a", "")


def test_distance():
    """The distance uses both measurements"""
    data = [((0, 5), "far"), ((3, 3), "near"), ((5, 0), "far")]
    _is(m.nearest(data, (1, 1), 1), "near", "(3, 3) is 2.8 away, and the others are 4.1 away.")


def test_tie():
    """For a tie, the closest neighbour decides"""
    data = [((3, 0), "b"), ((1, 0), "a"), ((9, 0), "b")]
    _is(m.nearest(data, (0, 0), 2), "a", "One a and one b, and the a is closer.")
    data = [((3, 0), "a"), ((1, 0), "b"), ((9, 0), "a")]
    _is(m.nearest(data, (0, 0), 2), "b", "One a and one b, and now the b is closer.")


def test_any_length():
    """It works with any number of measurements, and with no examples"""
    _is(m.nearest([((1, 2, 3), "x"), ((9, 9, 9), "y")], (1, 2, 4), 1), "x", "")
    _is(m.nearest([], (1, 2)), None, "Without examples there is nothing to go by.")
