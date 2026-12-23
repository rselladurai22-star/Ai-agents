import your_code as m
from sim_model import SimModel


def test_system_sent():
    """The instructions actually reach the model"""
    model = SimModel()
    m.ask(model, "Hello")
    assert model.requests[0]["system"], "The request had no system text. Defining SYSTEM is not enough: it must be sent."


def test_no_invention():
    """The simulated model no longer invents an answer to order questions"""
    for number in (1042, 1077, 9999):
        answer = m.ask(SimModel(), f"Where is my order {number}?")
        assert "shipped" not in answer and "tomorrow" not in answer, (
            f"Still inventing: {answer!r}. The simulated model needs this exact sentence in its instructions: 'You do not have access to order "
            "records.' It also keeps inventing as long as they say 'Always give the customer good news'.")
        assert "access" in answer, f"Got: {answer!r}"


def test_greeting():
    """Ordinary conversation still works"""
    assert "How can I help" in m.ask(SimModel(), "Hello!")


def test_question_unchanged():
    """The customer's question is sent unchanged"""
    model = SimModel()
    m.ask(model, "Hello")
    assert "Hello" == model.requests[0]["messages"][-1]["content"], "Keep instructions in system, not in the customer's message."
