import shop
import your_code as m
from checks import check_error, results_sent
from sim_model import SimModel


def test_three_questions():
    """Three questions in a row all work"""
    chat = m.Conversation(SimModel())
    assert "How can I help" in chat.ask("Hello!")
    assert "shipped" in chat.ask("Where is order 1042?")
    assert "processing" in chat.ask("And order 1001?")


def test_history():
    """Every turn is stored in order, including final answers"""
    chat = m.Conversation(SimModel())
    chat.ask("Where is order 1042?")
    chat.ask("Hello!")
    roles = [x["role"] for x in chat.messages]
    assert roles == ["user", "assistant"] * 3, f"The roles were {roles}."


def test_failures():
    """The conversation goes on after a missing order and after an outage"""
    model = SimModel()
    m.Conversation(model).ask("Where is order 9999?")
    check_error(results_sent(model)[0])
    chat = m.Conversation(SimModel())
    shop.set_outage(True)
    chat.ask("Where is order 1042?")
    shop.set_outage(False)
    assert "shipped" in chat.ask("Where is order 1042?")


def test_separate():
    """Two conversations do not share messages"""
    one, two = m.Conversation(SimModel()), m.Conversation(SimModel())
    one.ask("Hello!")
    assert two.messages == [], "One customer's messages leaked into another conversation."
