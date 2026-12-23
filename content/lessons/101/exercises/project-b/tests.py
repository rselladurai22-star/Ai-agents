def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import copy
import random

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


def _mixed(seed, count):
    """The same mixed cases each time: a model, a reading, a margin and limits."""
    rng = random.Random(seed)
    pick = lambda *options: options[int(rng.random() * len(options))]
    cases = []
    for _ in range(count):
        name = pick("shaking", "heat")
        limits = {n: pick(45, 60, 100, 130) for n in ("shaking", "heat", "third") if n == name or rng.random() < 0.7}
        reading = {n: pick(0, 10, 19.5, 30, 41, 45, 50, 51, 55, 59, 61, 90, 101, 120) for n in ("shaking", "heat", "third")}
        if rng.random() < 0.3:
            gone = pick("shaking", "heat", "third")
            reading[gone] = pick(None, "?", float("nan"))
            if rng.random() < 0.4:
                del reading[gone]
        cases.append(({"name": name, "line": pick(30, 50, 55)}, reading, pick(0, 1, 5, 9, 25), limits))
    return cases


def _groups(seed, count):
    """Readings that belong together, each with what really happened."""
    rng, groups = random.Random(seed), []
    number = lambda value: value if isinstance(value, (int, float)) else 0
    for model, _, margin, limits in _mixed(seed, count):
        groups.append((model, [(reading, rng.random() < (0.8 if number(reading.get(model["name"])) >= model["line"] - 6 else 0.1)) for _, reading, _, _ in _mixed(int(rng.random() * 1e6), 6)], margin, limits))
    return groups


def test_limit():
    """Above a safety limit, everything stops, by a rule"""
    got = _decide(_reading(101))
    assert (got["action"], got["by"]) == ("stop", "rule"), f"shaking is above its limit of 100. Got: {got}"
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


def test_mixed_learning():
    """It learns the right thing from 20 other sets of readings"""
    rng = random.Random(4)
    for name, line in [('shaking', 1), ('shaking', 6), ('shaking', 0), ('shaking', 1), ('shaking', 6), ('shaking', 0), ('shaking', 2), ('shaking', 2), ('shaking', 4), ('heat', 6), ('heat', 4), ('shaking', 4), ('shaking', 7), ('heat', 4), ('shaking', 1), ('shaking', 2), ('shaking', 8), ('shaking', 6), ('shaking', 0), ('heat', 2)]:
        history = [({"shaking": int(rng.random() * 9), "heat": int(rng.random() * 9)}, rng.random() < 0.5) for _ in range(6)]
        got = m.learn(history)
        assert got == {"name": name, "line": line}, f"From {history} it must learn {name} with a line at {line}. Got: {got!r}"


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
    got = [m.decide({"name": "shaking", "line": 50}, _reading(n), limits=WIDE)["action"] for n in (50.4, 50.5)]
    assert got == ["ask", "repair"], f"Without a margin in the call, it is 0.5: for 50.4 and 50.5, with a line at 50. Got: {got}"
    for name in LIMITS:
        got = m.decide(MODEL, {**dict.fromkeys(LIMITS, 0), name: LIMITS[name] + 1})
        assert got["action"] == "stop", f"Without limits in the call, LIMITS counts, and {name} is above {LIMITS[name]}. Got: {got}"
    got = _decide(_reading(51))
    assert got["by"] == "person", f"Got: {got}"
    got = [_decide(_reading(n))["action"] for n in (45, 46, 54, 55)]
    assert got == ["run", "ask", "ask", "repair"], f"For 45, 46, 54 and 55, with a line at 50 and a margin of 5. Got: {got}"
    got = _decide(_reading(50), 0)["action"]
    assert got == "repair", f"With a margin of 0, the line itself means repair. Got: {got!r}"


def test_missing():
    """With a missing value, a person decides"""
    for reading in (_reading(None), _reading(10, None), {"shaking": 10}, _reading("?"), _reading(float("nan")), _reading(10, float("nan"))):
        got = _decide(reading)
        assert (got["action"], got["by"]) == ("ask", "person"), f"For {reading}. Got: {got}"


def test_mixed_decisions():
    """150 mixed readings all get the right decision"""
    actions = {"s": ("stop", "rule"), "a": ("ask", "person"), "r": ("repair", "model"), "-": ("run", "model")}
    for (model, reading, margin, limits), letter in zip(_mixed(1, 150), "s-ssaaasss---srsa-aasssssa-a-s-a-aassssssrs-ssrss--sa-a-a--ss-asrsr-sa-r-asrarsssas--aas-sr-s-srsssasasss-r-assssrsas-srrr-s-r-sasss-rsaasasaa-sss-s-s"):
        got = m.decide(model, reading, margin, limits)
        assert (got["action"], got["by"]) == actions[letter], f"decide({model}, {reading}, {margin}, {limits}) must be {actions[letter]}. Got: {got}"


def test_why():
    """Each decision names the measurement behind it"""
    for reading, name in ((_reading(10, 101), "heat"), (_reading(70), "shaking"), (_reading(51), "shaking"), (_reading(10, None), "heat")):
        got = _decide(reading)
        assert name in str(got.get("why")).lower(), f"For {reading}, the reason must name {name}. Got: {got}"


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


def test_other_why():
    """Another cause gives another reason"""
    for one, two in ((_reading(101, 1), _reading(1, 101)), (_reading(None, 1), _reading(1, None))):
        got = _decide(one).get("why"), _decide(two).get("why")
        assert got[0] != got[1], f"{one} and {two} have different measurements behind the decision, so the reasons can't be the same. Got: {got}"


def test_other_model_why():
    """Another learned measurement gives another reason"""
    for value in (30, 51, 70):
        got = [_decide(_reading(value, value), model={"name": name, "line": 50}).get("why") for name in WIDE]
        assert got[0] != got[1], f"Both values are {value}. One model looks at {list(WIDE)[0]}, the other at {list(WIDE)[1]}, so the reasons can't be the same. Got: {got}"


def test_mixed_reasons():
    """In 150 mixed readings, the reason names a measurement that decided"""
    number = lambda value: isinstance(value, (int, float)) and value == value
    for model, reading, margin, limits in _mixed(1, 150):
        above = [n for n in limits if number(reading.get(n)) and reading[n] > limits[n]]
        behind = above or [n for n in limits if not number(reading.get(n))] or [model["name"]]
        got = m.decide(model, reading, margin, limits)
        assert any(n in str(got.get("why")).lower() for n in behind), f"decide({model}, {reading}, {margin}, {limits}) must name {' or '.join(behind)}. Got: {got}"


def test_mixed_reports():
    """20 mixed groups of readings all get the right report"""
    for (model, readings, margin, limits), numbers in zip(_groups(2, 20), [(0.333, 0, 0.167, 0.5), (1.0, 0, 0.333, 0.333), (1.0, 2, 0.333, 0.333), (1.0, 1, 0.167, 0.333), (1.0, 1, 0.333, 0.333), (1.0, 3, 0.0, 0.5), (1.0, 1, 0.333, 0.333), (1.0, 2, 0.167, 0.833), (1.0, 1, 0.167, 0.167), (1.0, 1, 0.167, 0.5), (1.0, 2, 0.333, 0.667), (1.0, 2, 0.0, 0.5), (1.0, 0, 0.167, 0.167), (1.0, 0, 0.667, 0.667), (1.0, 0, 0.0, 0.0), (1.0, 1, 0.167, 0.333), (1.0, 0, 0.167, 0.167), (0.8, 1, 0.167, 0.167), (1.0, 1, 0.167, 0.833), (1.0, 1, 0.0, 0.333)]):
        got, wanted = m.report(model, readings, margin, limits), dict(zip(("found", "false_alarms", "asked", "baseline"), numbers))
        assert all(got[k] is None if v is None else near(got[k], v) for k, v in wanted.items()), f"report({model}, {readings}, {margin}, {limits}) must be about {wanted}. Got: {got}"


def test_report_defaults():
    """Without a margin in the call, the usual one counts"""
    got = m.report({"name": "shaking", "line": 5}, [(_reading(5.4), False), (_reading(5.5), False)])
    assert got["asked"] == 0.5, f"With a line at 5 and a margin of 0.5, 5.4 is asked and 5.5 isn't. Got: {got}"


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


def test_cost_defaults():
    """Without more details, the usual margin, limits and prices count"""
    model = m.learn(PRACTICE)
    got = m.cost(model, UNSEEN), m.best_margin(model, UNSEEN, [2, 0, 1])
    assert got == (790, 0), f"The unseen readings cost 790 euros with a margin of 0.5, and 770 with a margin of 0, which is the cheapest. Got: {got}"


def test_cost_default_margin():
    """The cost uses the usual margin and prices too"""
    got = m.cost({"name": "shaking", "line": 5}, [(_reading(5.4), False), (_reading(5.5), False)])
    assert got == 170, f"With a line at 5 and a margin of 0.5, one is asked and one is repaired. Got: {got!r}"
    got = m.best_margin(MODEL, [(_reading(49, 0), True)], [0, 2], WIDE)
    assert got == 2, f"Asking a person costs less than a breakdown. Got: {got!r}"


def test_cost_stop():
    """Stopping a machine costs a repair"""
    got = m.cost(MODEL, [(_reading(10, 101), False), (_reading(10, 95), False)], 5, WIDE, PRICES)
    assert got == 100, f"One machine was stopped, which costs as much as a repair (100). The other is within the limits of this test, and ran well. Got: {got!r}"


def test_mixed_costs():
    """20 mixed groups of readings all get the right cost and the right margin"""
    for i, ((model, readings, margin, limits), (total, best)) in enumerate(zip(_groups(3, 20), [(620, 0), (115, 0), (453, 5), (410, 0), (70, 0), (682, 0), (340, 5), (120, 0), (453, 25), (500, 0), (125, 0), (274, 25), (520, 0), (115, 0), (861, 25), (510, 0), (110, 0), (95, 0), (530, 25), (75, 0)])):
        prices = [PRICES, {"breakdown": 30, "repair": 20, "person": 15}, {"breakdown": 500, "repair": 90, "person": 1}][i % 3]
        got = m.cost(model, readings, margin, limits, prices)
        assert got == total, f"cost({model}, {readings}, {margin}, {limits}, {prices}) must be {total}. Got: {got!r}"
        got = m.best_margin(model, readings, [25, 5, 9, 0, 1], limits, prices)
        assert got == best, f"best_margin({model}, {readings}, [25, 5, 9, 0, 1], {limits}, {prices}) must be {best}. Got: {got!r}"


def test_margin():
    """It finds the cheapest margin, and the smallest of equally cheap ones"""
    readings = [(_reading(47), True), (_reading(52), False), (_reading(70), True), (_reading(10), False)]
    got = m.best_margin(MODEL, readings, [30, 5, 0, 10], WIDE, PRICES)
    assert got == 5, f"They cost 1200 euros with 0, 220 with 5 or 10, and 230 with 30. Got: {got!r}"
    got = m.best_margin(MODEL, readings, [30, 5, 0, 10], WIDE, {"breakdown": 10, "repair": 10, "person": 1000})
    assert got == 0, f"With these prices a person is dearer than any mistake, so nobody should be asked. Got: {got!r}"
