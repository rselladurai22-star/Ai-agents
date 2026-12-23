def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import copy

import your_code as m
from pumps import LIMITS, PRACTICE, UNSEEN

MODEL = {"name": "shaking", "line": 50}
WIDE = {"shaking": 100, "heat": 100}
PRICES = {"breakdown": 1000, "repair": 100, "person": 10}


def _reading(one, two=1):
    return {"shaking": one, "heat": two}


def _decide(reading, margin=5, model=MODEL):
    got = m.decide(model, reading, margin, WIDE)
    assert isinstance(got, dict) and {"action", "by"} <= set(got) <= {"action", "by", "why"}, f"decide must return action, by and why. Got: {got!r}"
    return got


def test_limit():
    """Above a safety limit, everything stops, by a rule"""
    got = _decide(_reading(10, 101))
    assert (got["action"], got["by"]) == ("stop", "rule"), f"heat is above its limit of 100, although the model looks only at shaking. Got: {got}"


def test_limit_first():
    """A value above its limit stops the machine even if another value is missing"""
    got = _decide(_reading(None, 101))
    assert got["action"] == "stop", f"Got: {got}"


def test_learn():
    """It finds the measurement and the line in the old readings"""
    got = m.learn(PRACTICE)
    assert got == {"name": "shaking", "line": 5.2}, f"Got: {got!r}"


def test_learn_other():
    """It learns something else from other readings, and skips those with a missing value"""
    data = [(_reading(9, 1), False), (_reading(None, 9), False), (_reading(None, 8), False), (_reading(None, 7), False), (_reading(1, 5), True), (_reading(5, 6), True), (_reading(7, 2), False)]
    got = m.learn(data)
    assert got == {"name": "heat", "line": 5}, f"From 5 upwards, heat makes no mistake. Got: {got!r}"


def test_learn_equal():
    """Of equally good ones, it takes the first measurement and the lowest line"""
    got = m.learn([(_reading(7, 7), True), (_reading(5, 5), False), (_reading(3, 3), True)])
    assert got == {"name": "shaking", "line": 3}, f"Both measurements make one mistake with a line at 3 or at 7. Got: {got!r}"


def test_learn_gaps():
    """A reading that lacks a measurement is left out, also when it is the first"""
    got = m.learn([({"heat": 9}, False), (_reading(1, 9), False), (_reading(5, 9), True), ({"shaking": 8}, False), (_reading(8, float("nan")), False), (_reading(9, float("nan")), False), (_reading(9, "?"), False)])
    assert got == {"name": "shaking", "line": 5}, f"Only two of these readings are complete. The others lack a value, or have nan or a text. Got: {got!r}"


def test_learn_zero():
    """A value of 0 is a number like any other"""
    got = m.learn([(_reading(1, 0), False), (_reading(1, 5), True)])
    assert got == {"name": "heat", "line": 5}, f"Got: {got!r}"


def test_model():
    """Away from the line, the model decides"""
    assert _decide(_reading(70.5))["action"] == "repair", "Values can have decimals."
    got = [_decide(_reading(n)) for n in (30, 70)]
    assert [(g["action"], g["by"]) for g in got] == [("run", "model"), ("repair", "model")], f"For 30 and 70, with a line at 50. Got: {got}"
    got = _decide(_reading(1, 90), model={"name": "heat", "line": 50})
    assert got["action"] == "repair", f"This model looks at heat, which is 90, with a line at 50. Got: {got}"
    got = _decide(_reading(100, 100))
    assert got["action"] != "stop", f"Exactly at the limit is still allowed. Got: {got}"


def test_close():
    """Close to the line, a person decides"""
    got = [_decide(_reading(n))["action"] for n in (45, 46, 54, 55)]
    assert got == ["run", "ask", "ask", "repair"], f"For 45, 46, 54 and 55, with a line at 50 and a margin of 5. Got: {got}"
    got = _decide(_reading(50), 0)["action"]
    assert got == "repair", f"With a margin of 0, the line itself means repair. Got: {got!r}"


def test_missing():
    """With a missing value, a person decides"""
    for reading in (_reading(None), _reading(10, None), {"shaking": 10}, _reading("?"), _reading(float("nan")), _reading(10, float("nan"))):
        got = _decide(reading)
        assert (got["action"], got["by"]) == ("ask", "person"), f"For {reading}. Got: {got}"


def test_why():
    """Each decision names the measurement behind it"""
    for reading, name in ((_reading(10, 101), "heat"), (_reading(70), "shaking"), (_reading(51), "shaking"), (_reading(10, None), "heat")):
        got = _decide(reading)
        assert name in str(got.get("why")), f"For {reading}, the reason must name {name}. Got: {got}"


def test_report():
    """The report says what was found, what was a false alarm and how much went to a person"""
    readings = [(_reading(90), True), (_reading(10), True), (_reading(50), True), (_reading(80), False), (_reading(20), False)]
    got = m.report(MODEL, readings, 5, WIDE)
    assert isinstance(got, dict) and set(got) == {"found", "false_alarms", "asked", "baseline"}, f"Got: {got!r}"
    assert near(got["found"], 2 / 3) and got["false_alarms"] == 1 and near(got["asked"], 0.2), f"Of three breakdowns, one was let run. One healthy machine was repaired. One of five went to a person. Got: {got}"
    assert near(got["baseline"], 0.4), f"Always saying 'run' is right for the 2 of 5 that didn't break down. Got: {got}"


def test_stop_is_false_alarm():
    """Stopping a healthy machine is a false alarm too"""
    got = m.report(MODEL, [(_reading(10, 101), False), (_reading(20), False)], 5, WIDE)
    assert got["false_alarms"] == 1, f"The first machine was stopped, and it was healthy. Got: {got}"


def test_report_settings():
    """The report uses the margin and the limits that it is given"""
    readings = [(_reading(58), False), (_reading(10, 30), False)]
    got = m.report(MODEL, readings, 10, WIDE), m.report(MODEL, readings, 0, {**WIDE, **dict.fromkeys(list(WIDE)[1:], 20)})
    assert (got[0]["asked"], got[0]["false_alarms"]) == (0.5, 0) and (got[1]["asked"], got[1]["false_alarms"]) == (0, 2), f"With a margin of 10, one is asked. With a margin of 0 and a limit of 20 for the second measurement, one is repaired and one is stopped. Got: {got}"


def test_no_breakdown():
    """Without a single breakdown, found is None"""
    got = m.report(MODEL, [(_reading(10), False)], 5, WIDE)
    assert got["found"] is None and got["baseline"] == 1, f"Got: {got}"


def test_real():
    """On the unseen readings it finds every breakdown, with no false alarm"""
    model = m.learn(PRACTICE)
    before = copy.deepcopy(model)
    got = m.report(model, UNSEEN)
    assert got["found"] == 1 and got["false_alarms"] == 0 and near(got["asked"], 0.2), f"Got: {got}"
    assert model == before, "The model changed while it was being tested."


def test_cost():
    """Each outcome has its price"""
    readings = [(_reading(10), True), (_reading(90), True), (_reading(80), False), (_reading(50), True), (_reading(51), False), (_reading(20), False)]
    got = m.cost(MODEL, readings, 5, WIDE, PRICES)
    assert got == 1320, f"One breakdown (1000), two repairs (200), one that a person looked at and that then needed its repair (110), one that a person found to be healthy (10), and one that ran well (0). Got: {got!r}"


def test_cost_stop():
    """Stopping a machine costs a repair"""
    got = m.cost(MODEL, [(_reading(10, 101), False), (_reading(10, 95), False)], 5, WIDE, PRICES)
    assert got == 100, f"One machine was stopped, which costs as much as a repair (100). The other is within the limits of this test, and ran well. Got: {got!r}"


def test_margin():
    """It finds the cheapest margin, and the smallest of equally cheap ones"""
    readings = [(_reading(47), True), (_reading(52), False), (_reading(70), True), (_reading(10), False)]
    got = m.best_margin(MODEL, readings, [30, 5, 0, 10], WIDE, PRICES)
    assert got == 5, f"They cost 1200 euros with 0, 220 with 5 or 10, and 230 with 30. Got: {got!r}"
    got = m.best_margin(MODEL, readings, [30, 5, 0, 10], WIDE, {"breakdown": 10, "repair": 10, "person": 1000})
    assert got == 0, f"With these prices a person is dearer than any mistake, so nobody should be asked. Got: {got!r}"
