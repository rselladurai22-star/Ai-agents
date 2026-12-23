import your_code as m


def _route(rule, model, *more):
    got = m.route("hello", rule, model, *more)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Return the answer and who gave it. Got: {got!r}"
    return tuple(got)


def _never(message):
    raise AssertionError("The model was asked although a rule had the answer. That costs money for nothing.")


def test_rule():
    """When a rule knows the answer, the model isn't asked"""
    assert _route(lambda message: "yes", _never) == ("yes", "rule")


def test_empty_answer():
    """An answer of 0 is an answer. Only None means that the rule doesn't know"""
    got = _route(lambda message: 0, _never)
    assert got == (0, "rule"), f"Got: {got}"


def test_model():
    """A model that is sure enough answers"""
    got = _route(lambda message: None, lambda message: ("refund", 0.9))
    assert got == ("refund", "model"), f"Got: {got}"


def test_person():
    """A model that isn't sure passes it on, without its guess"""
    got = _route(lambda message: None, lambda message: ("refund", 0.79))
    assert got == (None, "person"), f"Got: {got}"


def test_minimum():
    """Exactly the minimum is enough, and it can be changed"""
    assert _route(lambda message: None, lambda message: ("a", 0.8))[1] == "model", "0.8 isn't below 0.8."
    assert _route(lambda message: None, lambda message: ("a", 0.8), 0.95)[1] == "person", "0.8 is below 0.95."


def test_summary():
    """The summary counts all three, also when one of them had nothing to do"""
    rule, model = (lambda message: "x" if message < 3 else None), (lambda message: ("y", message / 10))
    got = m.summary([1, 2, 4, 9], rule, model)
    assert got == {"rule": 2, "model": 1, "person": 1}, f"Got: {got!r}"
    got = m.summary([1], rule, model)
    assert got == {"rule": 1, "model": 0, "person": 0}, f"Got: {got!r}"


def test_summary_minimum():
    """The summary uses the minimum it is given"""
    got = m.summary([9], lambda message: None, lambda message: ("y", 0.9), 0.95)
    assert got == {"rule": 0, "model": 0, "person": 1}, f"Got: {got!r}"
