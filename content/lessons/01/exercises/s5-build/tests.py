import your_code as m
from sim_model import SimModel


def _steps(question):
    r = m.ask(SimModel(), question)
    return r, [s["step"] for s in r["trace"]]


def test_order():
    """One lookup gives question, call, result, answer"""
    _, steps = _steps("Where is order 1042?")
    assert steps == ["question", "tool_call", "tool_result", "answer"], f"The steps were {steps}."


def test_no_tool():
    """A greeting gives question, answer"""
    _, steps = _steps("Hello!")
    assert steps == ["question", "answer"], f"The steps were {steps}."


def test_details():
    """The call records its name and input, and the ids match"""
    r, _ = _steps("Where is order 1042?")
    call, result = r["trace"][1], r["trace"][2]
    assert call["name"] == "get_order" and call["input"] == {"order_id": 1042}, f"Got: {call!r}"
    assert call["id"] == result["id"], "Without matching ids you cannot tell which result belongs to which call."
    assert "shipped" in str(result["content"]), f"Got: {result!r}"


def test_failures_visible():
    """A failed lookup has ok set to False"""
    r, _ = _steps("Where are orders 1042 and 9999?")
    oks = [s["ok"] for s in r["trace"] if s["step"] == "tool_result"]
    assert oks == [True, False], f"The ok values were {oks}."


def test_private():
    """No private fields are written to the trace"""
    r, _ = _steps("Where is order 1042?")
    assert "Mill Lane" not in str(r["trace"]) and "4417" not in str(r["trace"]), "Logs are copied widely. Keep private data out."


def test_answer():
    """The last step holds the same text the customer sees"""
    r, _ = _steps("Where is order 1042?")
    assert r["trace"][-1]["text"] == r["text"]
