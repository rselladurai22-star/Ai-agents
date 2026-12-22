import json

import your_code as m
from sim_model import call


def test_first():
    """Runs get_order and returns its result as JSON text"""
    r = m.run_tool(call("get_order", {"order_id": 1042}, "call_7"))
    assert r and r["type"] == "tool_result" and r["tool_use_id"] == "call_7", f"Got: {r!r}"
    assert json.loads(r["content"]) == {"status": "shipped", "eta": "2027-03-14"}, f"Got: {r!r}"


def test_second():
    """Runs get_delivery_price with its own input name"""
    r = m.run_tool(call("get_delivery_price", {"delivery_speed": "express"}))
    assert r and json.loads(r["content"]) == {"pounds": 8}, f"Got: {r!r}"


def test_unknown():
    """An unknown tool gives an error result, not a crash"""
    r = m.run_tool(call("delete_order", {}, "call_9"))
    assert r and r.get("is_error") is True and r["tool_use_id"] == "call_9", f"Got: {r!r}"
    assert "delete_order" in r["content"], "Name the unknown tool so the log is useful."
    # A function that exists in your file but was never offered as a tool.
    m.refund_everyone = lambda **inputs: {"refunded": "everyone"}
    r = m.run_tool(call("refund_everyone", {}))
    assert r and r.get("is_error") is True, "The model ran a function that is not in TOOLS. Look names up in TOOLS only."
