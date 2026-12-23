import your_code as m

DATA = [(1, 5), (2, 8), (3, 13), (4, 16)]


def _train(*args, **more):
    got = m.train(*args, **more)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Return two things: w, and the number of steps. Got: {got!r}"
    return got


def test_result():
    """It still learns the same number"""
    w, _ = _train(DATA)
    assert abs(w - 4.133) < 0.01, f"Got: {w!r}"


def test_stops():
    """It stops long before 1,000 steps"""
    _, steps = _train(DATA)
    assert steps == 22, f"Step 22 is the first that moves w by less than 0.0001, and it counts as a step taken. You returned {steps}."


def test_most():
    """It never takes more steps than allowed"""
    assert _train(DATA, most=5)[1] == 5, f"Got: {_train(DATA, most=5)}"


def test_downwards():
    """A step downwards is not a tiny step"""
    w, _ = _train([(1, -5), (2, -10)])
    assert abs(w + 5) < 0.01, f"w should go down to -5. Got: {w!r}"
