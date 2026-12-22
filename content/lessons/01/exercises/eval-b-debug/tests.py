import json

import your_code as m
from sim_model import SimModel


def test_access():
    """One member's conversation is never sent with another's"""
    m.ask(SimModel(), "When is loan 301 due?", "M-4")
    model = SimModel()
    m.ask(model, "When is loan 415 due?", "M-6")
    assert "Dune" not in json.dumps(model.requests), "M-4's loan was sent to the model with M-6's question."


def test_size():
    """Separate questions do not make requests grow"""
    model = SimModel()
    for _ in range(4):
        m.ask(model, "When is loan 301 due?", "M-4")
    sizes = [len(r["messages"]) for r in model.requests]
    assert max(sizes) == 3, f"Messages per request: {sizes}"


def test_continue():
    """A conversation can still be continued on purpose"""
    chat, model = [], SimModel()
    m.ask(model, "When is loan 301 due?", "M-4", chat)
    text = m.ask(model, "And when is loan 302 due?", "M-4", chat)
    assert "Emma" in text and len(chat) == 8, f"Got: {text!r} with {len(chat)} messages"
