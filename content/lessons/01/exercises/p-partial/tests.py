import your_code as m
from sim_model import call


def _run(*ids):
    calls = [call("get_order", {} if i is None else {"order_id": i}, f"c{n}") for n, i in enumerate(ids)]
    return m.results_for(calls, "C-1")


def test_mixed():
    """A missing order does not stop the valid one"""
    r = _run(1042, 9999)
    assert [x["tool_use_id"] for x in r] == ["c0", "c1"], "Every call needs exactly one result."
    assert "shipped" in r[0]["content"] and not r[0].get("is_error")
    assert r[1].get("is_error") is True


def test_foreign():
    """Another customer's order is refused"""
    r = _run(1077, 1001)
    assert "delivered" not in r[0]["content"] and r[0].get("is_error") is True
    assert "processing" in r[1]["content"]


def test_no_id():
    """A call with no order_id gets an error result"""
    r = _run(None, 1042)
    assert len(r) == 2 and r[0].get("is_error") is True
