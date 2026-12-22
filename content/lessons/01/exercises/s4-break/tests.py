import json

import shop
import your_code as m
from sim_model import SimModel, call


def test_missing():
    """A missing order is reported as not found"""
    answer = m.ask(SimModel(), "Where is order 9999?").lower()
    assert "delivered" not in answer, f"The customer was told: {answer!r}"
    assert "found" in answer or "no order" in answer, f"Got: {answer!r}"


def test_flag():
    """The missing-order result is marked as an error"""
    r = m.lookup(call("get_order", {"order_id": 9999}))
    assert r.get("is_error") is True, f"Got: {r!r}"


def test_outage():
    """An outage gives a clear answer instead of a crash"""
    shop.set_outage(True)
    answer = m.ask(SimModel(), "Where is order 1042?").lower()
    assert "delivered" not in answer and "shipped" not in answer, f"Got: {answer!r}"
    assert "not found" not in answer and "no order" not in answer, "An outage is not a missing order. Say something different."


def test_no_internals():
    """Server names never reach the model"""
    shop.set_outage(True)
    model = SimModel()
    m.ask(model, "Where is order 1042?")
    assert "internal" not in json.dumps(model.requests), "The raw exception text names a private server."


def test_still_works():
    """A normal order still works"""
    assert "shipped" in m.ask(SimModel(), "Where is order 1042?")
