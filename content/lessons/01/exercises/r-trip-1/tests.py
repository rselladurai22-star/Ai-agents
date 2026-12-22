import json

import your_code as m

CONTENT = [{"type": "text", "text": "Checking."},
           {"type": "tool_use", "id": "a", "name": "get_hotel", "input": {"city": "Rome"}},
           {"type": "tool_use", "id": "b", "name": "get_hotel", "input": {"city": "Oslo"}}]


def test_order():
    """Results follow the order of the requests, not of arrival"""
    got = m.results_message(CONTENT, {"b": {"price": 140}, "a": {"price": 90}})
    assert got and got["role"] == "user", f"Got: {got!r}"
    assert [r["tool_use_id"] for r in got["content"]] == ["a", "b"]
    assert [json.loads(r["content"])["price"] for r in got["content"]] == [90, 140], "A price is attached to the wrong city."


def test_types():
    """Every block is a tool_result"""
    got = m.results_message(CONTENT, {"a": {}, "b": {}})
    assert [r["type"] for r in got["content"]] == ["tool_result", "tool_result"]


def test_missing():
    """A lookup that never finished gets an error result"""
    a, b = m.results_message(CONTENT, {"b": {"price": 140}})["content"]
    assert a.get("is_error") is True and "timed out" in a["content"], f"Got: {a!r}"
    assert not b.get("is_error")


def test_empty_data():
    """Data that is empty still counts as finished"""
    a = m.results_message(CONTENT, {"a": [], "b": 1})["content"][0]
    assert not a.get("is_error") and a["content"] == "[]", f"Got: {a!r}"
