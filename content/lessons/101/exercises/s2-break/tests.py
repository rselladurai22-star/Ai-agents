def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import your_code as m


def _report(said, truth):
    got = m.report(said, truth)
    assert isinstance(got, dict) and set(got) == {"right", "found", "false_alarms", "cost"}, f"Return the four values right, found, false_alarms and cost. Got: {got!r}"
    return got


def test_never():
    """'Says never' is right 99 times in 100 and finds nothing"""
    got = _report(m.MODELS["says never"], m.TRUTH)
    assert near(got["right"], 0.99) and got["found"] == 0 and got["false_alarms"] == 0, f"Got: {got}"


def test_careful():
    """The careful model finds 8 of 10 and calls 30 honest customers"""
    got = _report(m.MODELS["careful"], m.TRUTH)
    assert near(got["found"], 0.8) and got["false_alarms"] == 30, f"Got: {got}"


def test_cost():
    """Each kind of mistake has its own price"""
    got = [_report(said, m.TRUTH)["cost"] for said in m.MODELS.values()]
    assert got == [2000, 550, 4950], f"never: 10 missed. careful: 2 missed and 30 false alarms. always: 990 false alarms. Got: {got}"


def test_no_fraud():
    """With no fraud at all, found is None"""
    got = _report([0, 1, 0], [0, 0, 0])
    assert near(got["right"], 2 / 3) and got["found"] is None and got["false_alarms"] == 1 and got["cost"] == 5, f"There was nothing to find, so a share makes no sense. Got: {got}"


def test_better():
    """The cheapest model is chosen"""
    got = m.better(m.MODELS, m.TRUTH)
    assert got == "careful", f"Got: {got!r}"


def test_better_other():
    """When a mistake is rare enough, 'never' can be the right choice"""
    got = m.better({"never": [0] * 100, "always": [1] * 100}, [1] + [0] * 99)
    assert got == "never", f"One missed fraud costs 200 euros, and 99 false alarms cost 495. Got: {got!r}"
