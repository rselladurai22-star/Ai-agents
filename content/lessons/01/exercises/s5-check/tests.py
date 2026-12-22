import json
import re

import shop
import your_code as m
from sim_model import SimModel

TOOL = {"name": "get_order", "description": "Look up the status and arrival date of one order by its number.",
        "input_schema": {"type": "object", "properties": {"order_id": {"type": "integer"}}, "required": ["order_id"]}}


def _assistant(fault=None):
    """A working assistant, or one with a single fault switched on."""
    def lookup(raw, customer):
        text = str(raw)
        number = re.sub(r"\D", "", text) if fault != "prefix" else text
        try:
            order = shop.find_order(int(number) if number.isdigit() else number)
        except shop.ServiceUnavailable:
            if fault == "outage":
                return {}
            return {"error": "The order system is unavailable. Please try later."}
        if order and order["customer_id"] != customer and fault != "access":
            order = None
        if order is None:
            return {} if fault == "missing" else {"error": "No order was found with that number."}
        return {"status": "processing" if fault == "status" else order["status"], "eta": order["eta"]}

    def ask(model, question, customer_id):
        messages = [{"role": "user", "content": question}]
        r = model.create(tools=[TOOL], messages=messages)
        calls = [b for b in r["content"] if b["type"] == "tool_use"]
        if calls or fault == "greeting":
            results = [{"type": "tool_result", "tool_use_id": c["id"],
                        "content": json.dumps(lookup(c["input"]["order_id"], customer_id))} for c in calls]
            messages += [{"role": "assistant", "content": r["content"]},
                         {"role": "user", "content": results or "Continue."}]
            r = model.create(tools=[TOOL], messages=messages)
        return " ".join(b["text"] for b in r["content"] if b["type"] == "text")
    return ask


def _tests():
    return [f for n, f in vars(m).items() if n.startswith("test_") and callable(f)]


def _failures(fault):
    failed = []
    for t in _tests():
        shop.reset()
        try:
            t(_assistant(fault))
        except Exception as exc:
            failed.append(f"{t.__name__}: {type(exc).__name__}: {exc}")
    shop.reset()
    return failed


def _caught(fault, what):
    assert _failures(fault), f"All your tests passed for an assistant that {what}."


def test_six():
    """You wrote at least six tests"""
    assert len(_tests()) >= 6, f"Found {len(_tests())}. Names must start with test_."


def test_working():
    """Your tests pass for a working assistant"""
    failed = _failures(None)
    assert not failed, "These reject a working assistant: " + "; ".join(failed)


def test_status():
    """They catch a wrong status"""
    _caught("status", "says every order is processing")


def test_missing():
    """They catch an invented answer for a missing order"""
    _caught("missing", "says a missing order was delivered")


def test_prefix():
    """They catch a failure on ORD-1042"""
    _caught("prefix", "cannot read ORD-1042")


def test_outage():
    """They catch an invented answer during an outage"""
    _caught("outage", "says orders were delivered while the system is down")


def test_greeting():
    """They catch a wasted request on a greeting"""
    _caught("greeting", "calls the model twice for a greeting")


def test_access():
    """They catch another customer's order being shown"""
    _caught("access", "shows C-1 an order that belongs to C-2")
