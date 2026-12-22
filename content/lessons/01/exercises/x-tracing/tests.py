import time

import shop
import your_code as m
from sim_model import SimModel


def _results(question="Where are orders 1042 and 9999?"):
    return [s for s in m.ask(SimModel(), question)["trace"] if s["step"] == "tool_result"]


def test_number():
    """Every tool result has a time, including one that failed"""
    for step in _results():
        assert isinstance(step.get("ms"), (int, float)) and step["ms"] >= 0, f"Got: {step}"


def test_measures():
    """The time is that of the lookup, in milliseconds"""
    real = shop.find_order

    def slow(order_id):
        time.sleep(0.05)
        return real(order_id)

    shop.find_order = slow
    try:
        step = _results("Where is order 1042?")[0]
    finally:
        shop.find_order = real
    assert 40 <= step.get("ms", 0) < 2000, f"A 50 ms lookup was recorded as {step.get('ms')}."


def test_rest():
    """The rest of the trace is unchanged"""
    trace = m.ask(SimModel(), "Where is order 1042?")["trace"]
    assert [s["step"] for s in trace] == ["question", "tool_call", "tool_result", "answer"]
    assert "ms" in trace[2] and all("ms" not in s for i, s in enumerate(trace) if i != 2)
