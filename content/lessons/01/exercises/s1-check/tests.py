import your_code as m
from sim_model import TRACE, SimModel


def test_shape():
    """Returns the text and the token count"""
    r = m.ask_with_usage(SimModel(), "Hello")
    assert isinstance(r, dict) and set(r) == {"text", "tokens"}, f"Got: {r!r}"
    assert "How can I help" in r["text"], f"Got: {r['text']!r}"


def test_total():
    """Counts input and output tokens"""
    r = m.ask_with_usage(SimModel(), "Hello")
    usage = TRACE[-1]["response"]["usage"]
    expected = usage["input_tokens"] + usage["output_tokens"]
    assert r["tokens"] == expected, f"Expected {expected} from {usage}, got {r['tokens']}."


def test_one_call():
    """Asks the model once, not twice"""
    model = SimModel()
    m.ask_with_usage(model, "Hello")
    assert len(model.requests) == 1, "Every extra call costs money and time."
