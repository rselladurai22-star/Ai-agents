import copy

import your_code as m
from tickets import PRACTICE, UNSEEN

SMALL = [("red apple", "fruit"), ("red car", "traffic"), ("green apple", "fruit"), ("blue car", "traffic"), ("red pear", "fruit")]


def _predict(examples, text, *more):
    got = m.predict(m.train(examples), text, *more)
    assert isinstance(got, dict) and set(got) == {"label", "confidence"}, f"predict must return a dictionary with label and confidence. Got: {got!r}"
    return got


def _near(a, b):
    return isinstance(a, (int, float)) and abs(a - b) < 0.005


def test_known():
    """A word that only one label uses decides"""
    got = _predict(SMALL, "apple")
    assert got["label"] == "fruit" and _near(got["confidence"], 1), f"Got: {got}"


def test_votes():
    """Several words vote, and the confidence is the average"""
    data = SMALL + [("a grey bus", "city")]
    got = _predict(data, "red car")
    assert got["label"] == "traffic" and _near(got["confidence"], 0.667), f"'red' is fruit in 2 of 3 examples and traffic in 1 of 3. 'car' is always traffic. So traffic gets (1/3 + 1) / 2. Got: {got}"


def test_capitals():
    """Capitals and signs make no difference, in practice or in use"""
    got = _predict([("APPLE!", "fruit"), ("Car?", "traffic")], "apple, please")
    assert got["label"] == "fruit", f"Got: {got}"


def test_repeats():
    """A word counts once in each text"""
    got = _predict([("go go go", "a"), ("go", "b"), ("no", "c")], "go")
    assert _near(got["confidence"], 0.5), f"'go' occurs in one example of a and one of b. Got: {got}"


def test_nothing_known():
    """With no known word it doesn't guess"""
    got = _predict(PRACTICE, 'Bonjour')
    assert got == {"label": None, "confidence": 0}, f"Got: {got}"


def test_unsure():
    """Below the minimum it hands over to a person, and still says how sure it was"""
    data = SMALL + [("a grey bus", "city")]
    got = _predict(data, "red car", 0.7)
    assert got["label"] is None and _near(got["confidence"], 0.667), f"0.67 is below the minimum of 0.7. Got: {got}"


def test_minimum():
    """Without a minimum of your own, 0.6 is used, and exactly 0.6 is enough"""
    def mixed(a, b):
        return [("maybe", "a")] * a + [("maybe", "b")] * b + [("other", "c")]
    low, enough = _predict(mixed(5, 4), "maybe"), _predict(mixed(3, 2), "maybe")
    assert low["label"] is None and _near(low["confidence"], 0.556), f"5 of 9 is 0.56, which is below 0.6. Got: {low}"
    assert enough["label"] == "a", f"3 of 5 is 0.6, which is not below 0.6. Got: {enough}"


def test_common():
    """A word that every label uses has no vote"""
    got = _predict([("the pear", "fruit"), ("the car", "traffic")], "the pear")
    assert _near(got["confidence"], 1), f"Both labels use 'the', so only 'pear' counts. Got: {got}"
    assert _predict([("the pear", "fruit"), ("the car", "traffic")], "the")["label"] is None


def test_reasons():
    """It can show the words behind an answer, strongest first"""
    model = m.train(SMALL + [("a grey bus", "city")])
    got = m.reasons(model, "a red pear, or an apple", "fruit")
    assert list(got) == ["apple", "pear", "red"], f"apple and pear are always fruit, and red is in 2 of 3. For equal words use alphabetical order. Got: {got!r}"
    assert list(m.reasons(model, "blue car", "fruit")) == []
    got = list(m.reasons(m.train([("the pear", "fruit"), ("the car", "traffic")]), "the pear", "fruit"))
    assert got == ["pear"], f"Both labels use 'the', so it has no vote and is no reason. Got: {got}"


def test_evaluate():
    """It is scored on examples it has not seen, next to a baseline"""
    got = m.evaluate(m.train(SMALL), [("apple", "fruit"), ("pear", "traffic"), ("zebra", "traffic"), ("car", "traffic")])
    assert isinstance(got, dict) and set(got) == {"right", "unsure", "baseline"}, f"Got: {got!r}"
    assert _near(got["right"], 0.5) and _near(got["unsure"], 0.25), f"Two of four are right, and one has no known word. Got: {got}"
    assert _near(got["baseline"], 0.25), f"The most common label in practice is fruit. Always saying fruit is right once in four. Got: {got}"


def test_no_peeking():
    """Scoring doesn't teach the model anything"""
    model = m.train(SMALL)
    before = copy.deepcopy(model)
    m.evaluate(model, [("zebra", "traffic")])
    m.predict(model, "zebra")
    assert m.predict(model, "zebra")["label"] is None and (not isinstance(model, dict) or model == before), "The model changed while it was being tested."


def test_real():
    """On the unseen tickets, it beats the baseline"""
    got = m.evaluate(m.train(PRACTICE), UNSEEN)
    assert got["right"] >= 0.8 and got["right"] > got["baseline"], f"Expected at least 80% right. Got: {got}"
