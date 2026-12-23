import your_code as m
from deliveries import TOWN


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by


def _train(*args):
    got = m.train(*args)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Return two numbers, (w, b). Got: {got!r}"
    return got


def test_one_step():
    """One step moves both numbers, from the same misses"""
    w, b = _train([(2, 10)], 1, 0.1)
    assert near(w, 2) and near(b, 1), f"The miss is 10. So w moves by 0.1 * 10 * 2 = 2, and b by 0.1 * 10 = 1. Work out the misses once, before you change either. Got: {(w, b)}"


def test_two_numbers():
    """It finds 5 minutes for each km plus 3 to load"""
    w, b = _train([(1, 8), (2, 13), (3, 18)], 4000, 0.05)
    assert near(w, 5, 0.05) and near(b, 3, 0.05), f"Got: {(w, b)}"


def test_town():
    """It learns the town's two numbers"""
    w, b = _train(TOWN)
    assert near(w, 4, 0.05) and near(b, 5, 0.1), f"Expected about 4 and 5. Got: {(w, b)}"


def test_no_steps():
    """With no steps, nothing has been learned"""
    assert tuple(_train(TOWN, 0)) == (0, 0)
