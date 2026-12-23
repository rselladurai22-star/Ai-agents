def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import your_code as m
from approaches import APPROACHES

X = {"right": 0.9, "price": 0.5, "fixed": 10}


def test_nothing():
    """A day without items costs only the fixed part"""
    got = m.daily_cost(X, 0, 5)
    assert near(got, 10), f"Got: {got!r}"


def test_handling():
    """Each item has its price"""
    got = m.daily_cost(X, 100, 0)
    assert near(got, 60), f"10 fixed, and 100 items for 0.50 each. Got: {got!r}"


def test_mistakes():
    """Each wrong item costs extra"""
    got = m.daily_cost(X, 100, 3)
    assert near(got, 90), f"10 fixed, 50 for the items, and 10 of them are wrong at 3 euros each. Got: {got!r}"


def test_shop():
    """The numbers of the shop come out right"""
    got = [m.daily_cost(a, 1000, 1) for a in APPROACHES.values()]
    assert all(near(a, b, 0.01) for a, b in zip(got, [202, 110.2, 70, 620])), f"Expected 202, 110.20, 70 and 620. Got: {got}"


def test_cheapest():
    """Each approach is the cheapest somewhere"""
    got = [m.cheapest(APPROACHES, *x) for x in ((1000, 0.05), (100_000, 0.20), (1000, 1), (100, 50))]
    assert got == ["rules", "trained model", "language model", "person"], f"Got: {got}"


def test_other():
    """It works for other approaches too"""
    got = m.cheapest({"a": X, "b": {"right": 1, "price": 0, "fixed": 11}}, 10, 1)
    assert got == "b", f"a costs 10 + 5 + 1 = 16, and b costs 11. Got: {got!r}"
