import your_code as m
from sim_model import SimModel


def _moves(question):
    assert hasattr(m, "all_moves"), "Name the function all_moves."
    return m.all_moves(SimModel(), question)


def test_two():
    """Two orders give two requests, in order"""
    got = _moves("Where are orders 1001 and 1042?")
    assert got == [{"tool": "get_order", "input": {"order_id": 1001}}, {"tool": "get_order", "input": {"order_id": 1042}}], f"Got: {got!r}"


def test_one():
    """One order gives a list with one request"""
    got = _moves("Where is order 1042?")
    assert got == [{"tool": "get_order", "input": {"order_id": 1042}}], f"Got: {got!r}"


def test_none():
    """A greeting gives an empty list"""
    assert _moves("Hello!") == []
