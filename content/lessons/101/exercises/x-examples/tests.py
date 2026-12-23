import your_code as m


def test_middle():
    """The line is half-way between the last no and the first yes"""
    got = m.learn([(10, False), (20, False), (40, True), (50, True)])
    assert got == 30, f"Got: {got!r}"


def test_order():
    """The order of the examples makes no difference"""
    got = m.learn([(50, True), (20, False), (40, True), (10, False)])
    assert got == 30, f"Got: {got!r}"


def test_imperfect():
    """It still starts from the line with the fewest mistakes"""
    got = m.learn([(1, False), (2, True), (3, False), (4, False), (6, True), (7, True), (8, True)])
    assert got == 5, f"The best line is 6, with one mistake. The value below it is 4. Got: {got!r}"


def test_lowest():
    """When nothing is below the best line, the line itself is returned"""
    got = m.learn([(3, True), (5, True)])
    assert got == 3, f"Got: {got!r}"
