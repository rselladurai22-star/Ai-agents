import your_code as m
from sim_model import SimModel


def test_second_question():
    """A second question works after a lookup"""
    chat = m.Chat(SimModel())
    assert "shipped" in chat.ask("Where is order 1042?")
    assert "processing" in chat.ask("Thanks! And order 1001?")


def test_answers_kept():
    """The history includes the results and the final answers"""
    chat = m.Chat(SimModel())
    chat.ask("Where is order 1042?")
    roles = [x["role"] for x in chat.history]
    assert roles == ["user", "assistant", "user", "assistant"], f"The roles were {roles}."
    assert "shipped" in str(chat.history[-1]["content"]), "The model cannot refer back to an answer it is never shown."


def test_long():
    """Five questions in a row work"""
    chat = m.Chat(SimModel())
    for n in (1042, 1001, 1055, 1077, 1042):
        chat.ask(f"Where is order {n}?")
