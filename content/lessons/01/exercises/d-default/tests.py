import your_code as m
from sim_model import SimModel, call


def test_statuses():
    """Each order shows its own status"""
    for n, status in ((1042, "shipped"), (1077, "delivered"), (1001, "processing")):
        answer = m.ask(SimModel(), f"Where is order {n}?")
        assert status in answer, f"Order {n} is {status}. The customer was told: {answer!r}"


def test_missing():
    """A missing order is not given another order's status"""
    answer = m.ask(SimModel(), "Where is order 9999?")
    assert "processing" not in answer, f"Got: {answer!r}"


def test_no_silent_default():
    """If the input is missing, the result is an error"""
    r = m.run_tool(call("get_order", {}))
    assert r.get("is_error") is True, "The bug can come back while a missing input is quietly replaced by a default."
