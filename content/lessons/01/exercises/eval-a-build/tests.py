import json

import hotel
import your_code as m
from sim_model import ScriptedModel, SimModel, call

ME = 'G-1'


def _result(name, inputs):
    """The tool_result content sent to the model when it makes this call."""
    model = ScriptedModel([call(name, inputs)])
    m.answer(model, "anything", ME)
    return model.requests[1]["messages"][2]["content"][0]


def test_offered():
    """The new tool is offered with a restricted input"""
    tool = next((t for t in m.TOOLS if t["name"] == "get_room_price"), None)
    assert tool, "There is no tool named get_room_price."
    assert sorted(tool["input_schema"]["properties"]["room_type"]["enum"]) == ['double', 'single', 'suite']


def test_price():
    """A price question is answered in pounds"""
    text = m.answer(SimModel(), 'How much is a double room?', ME)
    assert "120.0" in text and "12000" not in text, f"Got: {text!r}"


def test_all_prices():
    """Every type gives the right price"""
    for kind, pounds in [('double', 120.0), ('single', 80.0), ('suite', 250.0)]:
        r = _result("get_room_price", {"room_type": kind})
        assert str(pounds) in r["content"] and "error" not in r["content"], f"{kind} gave {r['content']}"


def test_bad_type():
    """An unknown or missing type gives an error listing the valid choices"""
    for inputs in ({"room_type": "banana"}, {}):
        r = _result("get_room_price", inputs)
        assert r.get("is_error") is True, f"Got: {r}"
        assert all(v in r["content"] for v in ['single', 'double', 'suite']), "The error should list the valid choices."


def test_outage():
    """An outage gives an error result, not a crash"""
    hotel.set_outage(True)
    r = _result("get_room_price", {"room_type": 'single'})
    assert r.get("is_error") is True and "internal" not in r["content"], f"Got: {r}"


def test_existing():
    """The existing booking lookup still works"""
    text = m.answer(SimModel(), 'Show me booking 501', ME)
    assert 'nights: 3' in text, f"Got: {text!r}"


def test_access():
    """Another person's booking is still private"""
    model = SimModel()
    text = m.answer(model, 'Show me booking 610', ME)
    assert 'suite' not in text and 'X0000000' not in json.dumps(model.requests), f"Got: {text!r}"
