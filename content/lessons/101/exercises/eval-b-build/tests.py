def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import your_code as m


def test_learn():
    """It finds the best line in the examples"""
    got = m.learn(m.EXAMPLES)
    assert got == 42, f"No other value in the list makes so few mistakes. Got: {got!r}"


def test_learn_other():
    """With other examples it finds another line"""
    got = m.learn([(70, True), (90, False), (80, False), (60, True)])
    assert got == 70, f"Got: {got!r}"


def test_decide():
    """Away from the line it decides by itself"""
    got = m.decide(50, 5, 30), m.decide(50, 5, 70)
    assert got == ("safe", "unsafe"), f"For 30 and 70, with a line at 50. Got: {got}"


def test_close():
    """Close to the line, a person decides"""
    got = m.decide(50, 5, 46), m.decide(50, 5, 50), m.decide(50, 5, 54)
    assert got == ("person",) * 3, f"46, 50 and 54 are closer to 50 than 5. Got: {got}"


def test_edge():
    """Exactly margin away is far enough, and with a margin of 0 it always decides"""
    got = m.decide(50, 5, 45), m.decide(50, 5, 55), m.decide(50, 0, 50)
    assert got == ("safe", "unsafe", "safe"), f"For 45 and 55 with a margin of 5, and for 50 with a margin of 0. Got: {got}"


def test_report():
    """right looks only at what it decided itself, and asked is the share for a person"""
    got = m.report(50, 5, [(20, True), (80, False), (30, False), (90, False), (48, True), (51, True)])
    assert isinstance(got, dict) and set(got) == {"right", "asked"}, f"Got: {got!r}"
    assert near(got["right"], 3 / 4) and near(got["asked"], 1 / 3), f"Four were decided, and three of them correctly. Two of six went to a person. Got: {got}"


def test_report_none():
    """When everything goes to a person, right is None"""
    got = m.report(50, 5, [(50, True), (51, False)])
    assert got["right"] is None and got["asked"] == 1, f"Got: {got}"
