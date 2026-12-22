import your_code as m
from sim_model import SimModel


def _sent(*args):
    model = SimModel()
    m.ask(model, *args)
    assert len(model.requests) == 1, f"Made {len(model.requests)} requests."
    messages = model.requests[0]["messages"]
    assert len(messages) == 1, f"Sent {len(messages)} messages, expected one."
    return messages[0]["content"]


def test_facts():
    """The facts and the question travel in one message"""
    sent = _sent("Is the pool open?", "The pool is closed today.")
    assert "The pool is closed today." in sent and "Is the pool open?" in sent, f"Sent: {sent!r}"


def test_order():
    """The facts come before the question"""
    sent = _sent("Is the pool open?", "The pool is closed today.")
    assert "Is the pool open?" in sent and sent.index("The pool is closed") < sent.index("Is the pool open?"), f"Sent: {sent!r}"


def test_without():
    """Without facts, exactly the question is sent"""
    assert _sent("Hello!") == "Hello!"
