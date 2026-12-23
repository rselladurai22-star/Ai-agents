import your_code as m


def _best(examples):
    got = m.learn_best(examples)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Return a name and a line. Got: {got!r}"
    return tuple(got)


def test_peaches():
    """For the peaches, sugar decides, from 12 upwards"""
    got = _best(m.PEACHES)
    assert got == ("sugar", 12), f"With sugar and a line of 12 there is no mistake. Got: {got}"


def test_other_name():
    """It finds the useful measurement in other data, wherever it stands"""
    data = [({"noise": 3, "heat": 20}, False), ({"noise": 9, "heat": 21}, True), ({"noise": 8, "heat": 19}, True), ({"noise": 2, "heat": 22}, False)]
    assert _best(data) == ("noise", 8), f"Got: {_best(data)}"
    turned = [(dict(reversed(list(v.items()))), a) for v, a in data]
    assert _best(turned) == ("noise", 8), f"With heat listed first. Got: {_best(turned)}"


def test_imperfect():
    """When nothing is perfect, it takes the fewest mistakes"""
    data = [({"a": 1, "b": 5}, False), ({"a": 2, "b": 1}, True), ({"a": 3, "b": 6}, False), ({"a": 4, "b": 2}, True), ({"a": 5, "b": 3}, True)]
    assert _best(data) == ("a", 2), f"With a from 2 upwards there is one mistake. b does worse. Got: {_best(data)}"


def test_equal_lines():
    """For equally good lines, the lowest one"""
    data = [({"x": 7}, True), ({"x": 5}, False), ({"x": 3}, True)]
    assert _best(data) == ("x", 3), f"The lines 3 and 7 both make one mistake. Got: {_best(data)}"


def test_equal_names():
    """For equally good measurements, the first one"""
    data = [({"x": 9, "y": 1}, True), ({"x": 5, "y": 0}, False)]
    assert _best(data) == ("x", 9), f"x and y both make no mistake, and x is listed first. Got: {_best(data)}"
