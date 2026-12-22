import json

import your_code as m
from checks import check_together, results_sent, same_setup
from sim_model import SimModel


def test_answer():
    """The answer contains the real status and date"""
    answer = m.ask(SimModel(), "Where is order 1042?")
    assert answer and "shipped" in answer and "2027-03-14" in answer, f"Got: {answer!r}"


def test_conversation():
    """The second request holds question, tool request, tool result"""
    model = SimModel()
    m.ask(model, "Where is order 1042?")
    assert len(model.requests) == 2, f"Expected 2 requests, saw {len(model.requests)}."
    roles = [x["role"] for x in model.requests[1]["messages"]]
    assert roles == ["user", "assistant", "user"], f"The roles were {roles}."
    same_setup(model)


def test_two_orders():
    """Two orders in one question both get answered"""
    model = SimModel()
    answer = m.ask(model, "Where are orders 1042 and 1001?")
    assert answer and "shipped" in answer and "processing" in answer, f"Got: {answer!r}"
    check_together(model)


def test_private():
    """The address and card number are never sent to the model"""
    model = SimModel()
    m.ask(model, "Where is order 1042?")
    sent = json.dumps(model.requests)
    assert "Mill Lane" not in sent and "4417" not in sent, "The model received private fields. Pick only what it needs."
    content = str(results_sent(model)[0]["content"])
    assert "office chair" not in content and "C-1" not in content, f"Send only status and eta. Got: {content}"


def test_no_tool():
    """A greeting is answered with a single request"""
    model = SimModel()
    assert "How can I help" in m.ask(model, "Hello!")
    assert len(model.requests) == 1
