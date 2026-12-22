import json

import parcels
import your_code as m
from checks import check_failure, check_outage, check_together, result_of, results_sent, same_setup
from sim_model import ScriptedModel, SimModel, call

ME = "C-5"


def _text(question, who=ME, model=None):
    result = m.answer(model or SimModel(), question, who)
    assert isinstance(result, dict) and "text" in result, f"answer() must return {{'text': ..., 'trace': ...}}. Got: {result!r}"
    return result["text"]


def test_valid():
    """Answers a question about a valid parcel"""
    model = SimModel()
    text = _text("Where is parcel PK-501?", model=model)
    assert "in transit" in text and "Leeds depot" in text, f"Got: {text!r}"
    same_setup(model)


def test_two():
    """Answers a question about two parcels at once"""
    model = SimModel()
    text = _text("Where are parcels PK-501 and PK-502?", model=model)
    assert "in transit" in text and "held at customs" in text, f"Got: {text!r}"
    check_together(model)


def test_missing():
    """A parcel that is not there gives an error result with the reason not_found"""
    text = _text("Where is parcel PK-999?").lower()
    assert "has been delivered" not in text, f"Got: {text!r}"
    check_failure(result_of(m.answer, ME, "Where is parcel PK-999?"), "not_found", *['in transit', 'Leeds depot', 'delivered'])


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
        check_failure(result_of(m.answer, ME, tool="get_parcel", inputs=inputs), "invalid")


def test_unknown_tool():
    """An unknown tool name gives an error result, not a crash"""
    r = m.answer(ScriptedModel([call("delete_everything", {})]), "anything", ME)
    assert [s["ok"] for s in r["trace"] if s["step"] == "tool_result"] == [False]
    check_failure(result_of(m.answer, ME, tool="delete_everything", inputs={}), "unknown_tool")


def test_outage():
    """An outage has its own reason and its own sentence, and names no server"""
    missing = result_of(m.answer, ME, "Where is parcel PK-999?")["content"]
    invalid = result_of(m.answer, ME, tool="get_parcel", inputs={"parcel_id": "banana"})["content"]
    parcels.set_outage(True)
    r = result_of(m.answer, ME, "Where is parcel PK-501?")
    check_outage(r, missing, invalid)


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
    content = str(results_sent(model)[0]["content"])
    for extra in ['C-5']:
        assert extra not in content, f"{extra!r} was sent to the model. Pick only the fields it needs."


def test_greeting():
    """Answers a greeting with a single request and no tool"""
    model = SimModel()
    assert "How can I help" in _text("Hello!", model=model)
    assert len(model.requests) == 1, f"Made {len(model.requests)} requests."


def test_trace():
    """Records question, tool call, tool result and answer, and what each contained"""
    model = SimModel()
    r = m.answer(model, "Where is parcel PK-501?", ME)
    t, asked = r["trace"], next(b for b in model.requests[1]["messages"][1]["content"] if b["type"] == "tool_use")
    assert [s["step"] for s in t] == ["question", "tool_call", "tool_result", "answer"], f"Got: {[s['step'] for s in t]}"
    assert t[1]["id"] == t[2]["id"] == asked["id"] and t[2]["ok"] is True
    assert t[0].get("text") == "Where is parcel PK-501?", f"The question step should hold the question as text. Got: {t[0]}"
    assert (t[1].get("name"), t[1].get("input")) == (asked["name"], asked["input"]), f"The tool_call step should hold the name and input. Got: {t[1]}"
    assert "in transit" in str(t[2].get("content")), f"The tool_result step should hold the content. Got: {t[2]}"
    assert t[3].get("text") == r["text"], f"The answer step should hold the text that is returned. Got: {t[3]}"


def test_price():
    """Answers a question about the price of sending a parcel"""
    model = SimModel()
    text = _text("How much does it cost to send a medium parcel?", model=model)
    chosen = [b["name"] for r in model.requests[1:2] for b in r["messages"][1]["content"] if b["type"] == "tool_use"]
    assert chosen == ["get_sending_price"], f"Asked 'How much does it cost to send a medium parcel?', the model chose {chosen or 'no tool'}. Look at the names, the descriptions and the values the input allows."
    assert "5.90" in text, f"Got: {text!r}"


def test_price_bad_size():
    """A wrong or missing size, or an outage, gives an error result, not a crash"""
    for inputs in ({"size": "enormous"}, {"size": None}, {}):
        check_failure(result_of(m.answer, ME, tool="get_sending_price", inputs=inputs), "invalid")
    parcels.set_outage(True)
    check_failure(result_of(m.answer, ME, tool="get_sending_price", inputs={"size": "small"}), "unavailable")
