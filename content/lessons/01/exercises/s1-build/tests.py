import your_code as m
from sim_model import ScriptedModel, SimModel


def test_request():
    """Sends exactly one user message containing the question"""
    model = SimModel()
    m.ask(model, "Hello there")
    assert len(model.requests) == 1, f"Expected 1 request, saw {len(model.requests)}."
    sent = model.requests[0]["messages"]
    assert sent == [{"role": "user", "content": "Hello there"}] or sent == [
        {"role": "user", "content": [{"type": "text", "text": "Hello there"}]}], f"Your messages were {sent}."


def test_text():
    """Returns the answer as text, not the whole response"""
    answer = m.ask(SimModel(), "Hello there")
    assert isinstance(answer, str), f"Expected text, got {type(answer).__name__}."
    assert "How can I help" in answer, f"Got: {answer!r}"


def test_many_blocks():
    """Keeps the text from every text block, and skips other types"""
    model = ScriptedModel([[{"type": "text", "text": "Part one."}, {"type": "other", "data": 1},
                            {"type": "text", "text": "Part two."}]])
    answer = m.ask(model, "Hi")
    assert answer and "Part one." in answer and "Part two." in answer, f"Got: {answer!r}"
