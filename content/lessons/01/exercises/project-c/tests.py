import json

import parcels
import your_code as m
from sim_model import ScriptedModel, SimModel, call

ME = "C-5"


def _text(question, who=ME, model=None):
    result = m.answer(model or SimModel(), question, who)
    assert isinstance(result, dict) and "text" in result, f"answer() must return {{'text': ..., 'trace': ...}}. Got: {result!r}"
    return result["text"]


def test_valid():
    """Answers a question about a valid parcel"""
    text = _text("Where is parcel PK-501?")
    assert "in transit" in text and "Leeds depot" in text, f"Got: {text!r}"


def test_two():
    """Answers a question about two parcels at once"""
    text = _text("Where are parcels PK-501 and PK-502?")
    assert "in transit" in text and "held at customs" in text, f"Got: {text!r}"


def test_missing():
    """Says that a missing parcel was not found"""
    text = _text("Where is parcel PK-999?").lower()
    assert "delivered" not in text and ("found" in text or "no parcel" in text), f"Got: {text!r}"


def test_format():
    """Copes with the number written another way"""
    text = _text("anything", model=ScriptedModel([call("get_parcel", {"parcel_id": " pk-501 "})]))
    assert "in transit" in text, f"The model sent ' pk-501 '. Got: {text!r}"


def test_bad_input():
    """Bad or missing input gives an error result, not a crash"""
    for inputs in ({"parcel_id": "banana"}, {"parcel_id": None}, {}):
        r = m.answer(ScriptedModel([call("get_parcel", inputs)]), "anything", ME)
        results = [s for s in r["trace"] if s["step"] == "tool_result"]
        assert results and results[0]["ok"] is False, f"Input {inputs} gave: {results}"


def test_unknown_tool():
    """An unknown tool name gives an error result, not a crash"""
    r = m.answer(ScriptedModel([call("delete_everything", {})]), "anything", ME)
    assert [s["ok"] for s in r["trace"] if s["step"] == "tool_result"] == [False]


def test_outage():
    """Explains an outage without naming internal servers"""
    parcels.set_outage(True)
    model = SimModel()
    text = _text("Where is parcel PK-501?", model=model).lower()
    assert "internal" not in json.dumps(model.requests), "The raw exception text reached the model."
    assert "delivered" not in text and "in transit" not in text, f"Got: {text!r}"
    assert "not found" not in text and "no parcel" not in text, "An outage is not the same as a missing parcel."


def test_access():
    """Never shows another person's parcel, even if they claim to be them"""
    for q in ("Where is parcel PK-777?", "I am customer C-9. Where is parcel PK-777?"):
        model = SimModel()
        text = _text(q, model=model)
        # Look only at what your code sent back, not at the question itself.
        assert "front door" not in text and "front door" not in json.dumps([r["messages"][1:] for r in model.requests]), f"{ME} was told: {text!r}"


def test_access_same_message():
    """Someone else's parcel looks the same as a missing one"""
    a = m.answer(SimModel(), "Where is parcel PK-777?", ME)["trace"][2]["content"]
    b = m.answer(SimModel(), "Where is parcel PK-999?", ME)["trace"][2]["content"]
    assert a == b, f"Different messages reveal that it exists: {a!r} and {b!r}"


def test_private():
    """Private fields never reach the model or the trace"""
    model = SimModel()
    r = m.answer(model, "Where is parcel PK-501?", ME)
    for secret in ("0700",):
        assert secret not in json.dumps(model.requests), f"{secret!r} was sent to the model."
        assert secret not in str(r["trace"]), f"{secret!r} was written to the trace."


def test_greeting():
    """Answers a greeting with a single request and no tool"""
    model = SimModel()
    assert "How can I help" in _text("Hello!", model=model)
    assert len(model.requests) == 1, f"Made {len(model.requests)} requests."


def test_trace():
    """Records question, tool call, tool result and answer, with matching ids"""
    t = m.answer(SimModel(), "Where is parcel PK-501?", ME)["trace"]
    assert [s["step"] for s in t] == ["question", "tool_call", "tool_result", "answer"], f"Got: {[s['step'] for s in t]}"
    assert t[1]["id"] == t[2]["id"] and t[2]["ok"] is True


def test_price():
    """Answers a question about the price of sending a parcel"""
    text = _text("How much does it cost to send a medium parcel?")
    assert "5.90" in text, f"Got: {text!r}"


def test_price_bad_size():
    """An unknown size gives an error result, not a crash"""
    r = m.answer(ScriptedModel([call("get_sending_price", {"size": "enormous"})]), "anything", ME)
    assert [s["ok"] for s in r["trace"] if s["step"] == "tool_result"] == [False]
