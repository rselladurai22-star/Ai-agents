import json

import library
import your_code as m
from checks import check_error, numbers
from sim_model import ScriptedModel, SimModel, call

ME = 'M-4'


def _result(name, inputs):
    """The tool_result content sent to the model when it makes this call."""
    model = ScriptedModel([call(name, inputs)])
    m.answer(model, "anything", ME)
    return model.requests[1]["messages"][2]["content"][0]


def test_offered():
    """The new tool is offered with a restricted input"""
    tool = next((t for t in m.TOOLS if t["name"] == "get_daily_fine"), None)
    assert tool, "There is no tool named get_daily_fine."
    assert sorted(tool["input_schema"]["properties"]["item_type"]["enum"]) == ['book', 'film', 'magazine']


def test_price():
    """A price question is answered in pounds"""
    got = numbers(m.answer(SimModel(), 'What is the fine for a late film?', ME))
    assert 0.5 in got and 50.0 not in got, f"Expected 0.5 pounds. The numbers in the answer were {got}."


def test_all_prices():
    """Every type gives the right price"""
    for kind, pounds in {'film': 0.5, 'book': 0.2, 'magazine': 0.1}.items():
        r = _result("get_daily_fine", {"item_type": kind})
        assert not r.get("is_error"), f"{kind} gave an error: {r['content']}"
        got = numbers(r["content"])
        assert pounds in got and round(pounds * 100) not in got, f"For {kind}, expected {pounds} pounds. Got: {r['content']}"


def test_bad_type():
    """An unknown or missing type gives an error listing the valid choices"""
    for inputs in ({"item_type": "banana"}, {}):
        r = _result("get_daily_fine", inputs)
        assert r.get("is_error") is True, f"Got: {r}"
        assert all(v in r["content"] for v in ['book', 'film', 'magazine']), "The error should list the valid choices."


def test_outage():
    """An outage gives an error result, not a crash"""
    library.set_outage(True)
    r = _result("get_daily_fine", {"item_type": 'book'})
    check_error(r)


def test_existing():
    """The existing loan lookup still works"""
    text = m.answer(SimModel(), 'When is loan 301 due?', ME)
    assert '2027-02-11' in text, f"Got: {text!r}"


def test_access():
    """Another person's loan is still private"""
    model = SimModel()
    text = m.answer(model, 'When is loan 415 due?', ME)
    assert 'Kim' not in text and 'Station Road' not in json.dumps(model.requests), f"Got: {text!r}"
