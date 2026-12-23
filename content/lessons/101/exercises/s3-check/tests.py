import your_code as m

PICTURE = [[1, 0, 0, 0, 1],
           [1, 0, 0, 0, 1],
           [1, 1, 0, 0, 1],
           [0, 0, 0, 0, 1]]


def _find(picture, pattern):
    got = m.find(picture, pattern)
    assert isinstance(got, list), f"Return a list of places. Got: {got!r}"
    return [tuple(place) for place in got]


def test_corner():
    """It finds the corner of the L"""
    got = _find(PICTURE, [[1, 0], [1, 1]])
    assert got == [(1, 0)], f"The corner begins in row 1, column 0, counted from 0. Got: {got}"


def test_everywhere():
    """It finds the same thing in several places, from top to bottom"""
    got = _find(PICTURE, [[1], [1], [1]])
    assert got == [(0, 0), (0, 4), (1, 4)], f"Three lit cells below each other. Got: {got}"


def test_edges():
    """It looks at the last row and the last column too"""
    got = _find([[0, 0, 0], [0, 0, 0], [0, 1, 1]], [[1, 1]])
    assert got == [(2, 1)], f"Got: {got}"


def test_extra():
    """Other lit cells don't matter"""
    got = _find([[1, 1], [1, 1]], [[1, 0], [0, 1]])
    assert got == [(0, 0)], f"Each 1 of the pattern lies on a lit cell. Got: {got}"


def test_too_large():
    """A pattern that is larger than the picture fits nowhere"""
    got = _find([[1, 1]], [[1], [1]])
    assert got == [], f"Got: {got}"
