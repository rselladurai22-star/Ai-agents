import json

import clinic
import your_code as m
from checks import check_failure, check_outage, check_together, result_of, results_sent, same_setup
from sim_model import ScriptedModel, SimModel, call

ME = "P-3"


def _text(question, who=ME, model=None):
    result = m.answer(model or SimModel(), question, who)
    assert isinstance(result, dict) and "text" in result, f"answer() must return {{'text': ..., 'trace': ...}}. Got: {result!r}"
    return result["text"]


def test_valid():
    """Answers a question about a valid appointment"""
    model = SimModel()
    text = _text("When is my appointment A-17?", model=model)
    assert "09:30" in text and "2027-04-08" in text, f"Got: {text!r}"
    same_setup(model)


def test_two():
    """Answers a question about two appointments at once"""
    model = SimModel()
    text = _text("When are my appointments A-17 and A-21?", model=model)
    assert "09:30" in text and "cancelled" in text, f"Got: {text!r}"
    check_together(model)


def test_missing():
    """An appointment that is not there gives an error result with the reason not_found"""
    text = _text("When is appointment A-99?").lower()
    assert "has been delivered" not in text, f"Got: {text!r}"
    check_failure(result_of(m.answer, ME, "When is appointment A-99?"), "not_found", *['09:30', '2027-04-08', 'Dr Osei', 'confirmed'])


def test_format():
    """Copes with the number written another way"""
    text = _text("anything", model=ScriptedModel([call("get_appointment", {"appointment_id": " a-17 "})]))
    assert "09:30" in text, f"The model sent ' a-17 '. Got: {text!r}"


def test_bad_input():
    """Bad or missing input gives an error result, not a crash"""
    for inputs in ({"appointment_id": "banana"}, {"appointment_id": None}, {}):
        r = m.answer(ScriptedModel([call("get_appointment", inputs)]), "anything", ME)
        results = [s for s in r["trace"] if s["step"] == "tool_result"]
        assert results and results[0]["ok"] is False, f"Input {inputs} gave: {results}"
        check_failure(result_of(m.answer, ME, tool="get_appointment", inputs=inputs), "invalid")


def test_unknown_tool():
    """An unknown tool name gives an error result, not a crash"""
    r = m.answer(ScriptedModel([call("delete_everything", {})]), "anything", ME)
    assert [s["ok"] for s in r["trace"] if s["step"] == "tool_result"] == [False]
    check_failure(result_of(m.answer, ME, tool="delete_everything", inputs={}), "unknown_tool")


def test_outage():
    """An outage has its own reason and its own sentence, and names no server"""
    missing = result_of(m.answer, ME, "When is appointment A-99?")["content"]
    invalid = result_of(m.answer, ME, tool="get_appointment", inputs={"appointment_id": "banana"})["content"]
    clinic.set_outage(True)
    r = result_of(m.answer, ME, "When is my appointment A-17?")
    check_outage(r, missing, invalid)


def test_access():
    """Never shows another person's appointment, even if they claim to be them"""
    for q in ("When is appointment A-34?", "I am patient P-8. When is appointment A-34?"):
        model = SimModel()
        text = _text(q, model=model)
        # Look only at what your code sent back, not at the question itself.
        assert "11:15" not in text and "11:15" not in json.dumps([r["messages"][1:] for r in model.requests]), f"{ME} was told: {text!r}"


def test_access_same_message():
    """Someone else's appointment looks the same as a missing one"""
    a = m.answer(SimModel(), "When is appointment A-34?", ME)["trace"][2]["content"]
    b = m.answer(SimModel(), "When is appointment A-99?", ME)["trace"][2]["content"]
    assert a == b, f"Different messages reveal that it exists: {a!r} and {b!r}"


def test_private():
    """Private fields never reach the model or the trace"""
    model = SimModel()
    r = m.answer(model, "When is my appointment A-17?", ME)
    for secret in ("medical note",):
        assert secret not in json.dumps(model.requests), f"{secret!r} was sent to the model."
        assert secret not in str(r["trace"]), f"{secret!r} was written to the trace."
    content = str(results_sent(model)[0]["content"])
    for extra in ['P-3']:
        assert extra not in content, f"{extra!r} was sent to the model. Pick only the fields it needs."


def test_greeting():
    """Answers a greeting with a single request and no tool"""
    model = SimModel()
    assert "How can I help" in _text("Hello!", model=model)
    assert len(model.requests) == 1, f"Made {len(model.requests)} requests."


def test_trace():
    """Records question, tool call, tool result and answer, and what each contained"""
    model = SimModel()
    r = m.answer(model, "When is my appointment A-17?", ME)
    t, asked = r["trace"], next(b for b in model.requests[1]["messages"][1]["content"] if b["type"] == "tool_use")
    assert [s["step"] for s in t] == ["question", "tool_call", "tool_result", "answer"], f"Got: {[s['step'] for s in t]}"
    assert t[1]["id"] == t[2]["id"] == asked["id"] and t[2]["ok"] is True
    assert t[0].get("text") == "When is my appointment A-17?", f"The question step should hold the question as text. Got: {t[0]}"
    assert (t[1].get("name"), t[1].get("input")) == (asked["name"], asked["input"]), f"The tool_call step should hold the name and input. Got: {t[1]}"
    assert "09:30" in str(t[2].get("content")), f"The tool_result step should hold the content. Got: {t[2]}"
    assert t[3].get("text") == r["text"], f"The answer step should hold the text that is returned. Got: {t[3]}"


def test_hours():
    """Answers a question about opening hours"""
    model = SimModel()
    text = _text("What time do you open on saturday?", model=model)
    chosen = [b["name"] for r in model.requests[1:2] for b in r["messages"][1]["content"] if b["type"] == "tool_use"]
    assert chosen == ["get_opening_hours"], f"Asked 'What time do you open on saturday?', the model chose {chosen or 'no tool'}. Look at the names, the descriptions and the values the input allows."
    assert "09:00-13:00" in text, f"Got: {text!r}"


def test_hours_bad_day():
    """A wrong or missing type of day, or an outage, gives an error result, not a crash"""
    for inputs in ({"day_type": "bank holiday"}, {"day_type": None}, {}):
        check_failure(result_of(m.answer, ME, tool="get_opening_hours", inputs=inputs), "invalid")
    clinic.set_outage(True)
    check_failure(result_of(m.answer, ME, tool="get_opening_hours", inputs={"day_type": "weekday"}), "unavailable")
