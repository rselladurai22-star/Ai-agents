import your_code as m
from sim_model import SimModel


def _check(question, requests, lookups, fact):
    model = SimModel()
    got = m.ask(model, question)
    assert isinstance(got, dict), f"Return a dictionary. Got: {got!r}"
    assert fact in got["text"], f"The answer changed: {got['text']!r}"
    assert (got["requests"], got["lookups"]) == (requests, lookups), f"For {question!r}: got {got}, expected {requests} requests and {lookups} lookups."
    assert got["requests"] == len(model.requests)


def test_greeting():
    """A greeting makes 1 request and 0 lookups"""
    _check("Hello!", 1, 0, "How can I help")


def test_one():
    """One order makes 2 requests and 1 lookup"""
    _check("Where is order 1042?", 2, 1, "shipped")


def test_two():
    """Two orders make 2 requests and 2 lookups"""
    _check("Where are orders 1042 and 1001?", 2, 2, "processing")
