import json

import shop
import your_code as m
from checks import check_failure, check_outage
from sim_model import SimModel, call

FACTS = ["processing", "shipped", "cancelled", "delivered", "2027-"]


def test_missing():
    """An order that is not there gives an error result with the reason not_found"""
    answer = m.ask(SimModel(), "Where is order 9999?").lower()
    assert "has been delivered" not in answer, f"The customer was told: {answer!r}"
    check_failure(m.lookup(call("get_order", {"order_id": 9999})), "not_found", *FACTS)


def test_flag():
    """The missing-order result is marked as an error"""
    r = m.lookup(call("get_order", {"order_id": 9999}))
    assert r.get("is_error") is True, f"Got: {r!r}"


def test_outage():
    """An outage has its own reason and its own sentence"""
    missing = m.lookup(call("get_order", {"order_id": 9999}))["content"]
    shop.set_outage(True)
    r = m.lookup(call("get_order", {"order_id": 1042}))
    check_outage(r, missing)


def test_no_internals():
    """Server names never reach the model"""
    shop.set_outage(True)
    model = SimModel()
    m.ask(model, "Where is order 1042?")
    assert ".internal" not in json.dumps(model.requests), "The raw exception text names a private server."


def test_still_works():
    """A normal order still works"""
    assert "shipped" in m.ask(SimModel(), "Where is order 1042?")
