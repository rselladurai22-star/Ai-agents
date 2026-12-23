import your_code as m

SCORES = {"Paris": 3, "Lyon": 1, "Rome": 0}


def _best(temperature):
    got = m.shares(SCORES, temperature)
    assert isinstance(got, dict) and set(got) == set(SCORES), f"Got: {got!r}"
    assert abs(sum(got.values()) - 1) < 0.001, f"The shares add up to {sum(got.values())}."
    return got["Paris"]


def test_cool():
    """At 0.2 the best word gets almost everything"""
    assert _best(0.2) > 0.99, f"Paris got {_best(0.2):.2f}."


def test_warm():
    """At 2 the others get more of a chance"""
    assert abs(_best(2) - 0.629) < 0.01, f"Expected about 0.63. Paris got {_best(2):.2f}."


def test_same():
    """At 1 nothing changes"""
    assert abs(_best(1) - 0.844) < 0.01, f"Expected about 0.84. Paris got {_best(1):.2f}."


def test_order():
    """The higher the temperature, the smaller the best word's share"""
    got = [_best(t) for t in (0.1, 0.5, 1, 2, 5)]
    assert got == sorted(got, reverse=True), f"For 0.1, 0.5, 1, 2 and 5: {[round(x, 2) for x in got]}"
