import your_code as m
from sim_model import SimModel


def test_system_sent():
    """The instructions actually reach the model"""
    model = SimModel()
    m.ask(model, "Hello")
    assert model.requests[0]["system"], "The request had no system text. Defining SYSTEM is not enough: it must be sent."


def test_no_invention():
    """Order questions no longer get an invented answer"""
    for number in (1042, 1077, 9999):
        answer = m.ask(SimModel(), f"Where is my order {number}?")
        assert "shipped" not in answer and "tomorrow" not in answer, (
            f"Still inventing: {answer!r}. The practice model looks for plain statements, such as 'You do not have access to order "
            "records' or 'Never guess'. If yours has one, look for a sentence that orders the opposite, such as 'Say it has shipped' or 'Always give good news'.")
        assert "access" in answer, f"Got: {answer!r}"


def test_greeting():
    """Ordinary conversation still works"""
    assert "How can I help" in m.ask(SimModel(), "Hello!")


def test_question_unchanged():
    """The customer's question is sent unchanged"""
    model = SimModel()
    m.ask(model, "Hello")
    assert "Hello" == model.requests[0]["messages"][-1]["content"], "Keep instructions in system, not in the customer's message."
