import your_code as m
from sim_model import SimModel


def _input(question):
    content = SimModel().create(tools=[m.PRICE_TOOL], messages=[{"role": "user", "content": question}])["content"]
    return [(b["name"], b["input"]) for b in content if b["type"] == "tool_use"]


def test_enum():
    """The schema only allows standard or express"""
    schema = m.PRICE_TOOL.get("input_schema", {})
    speed = schema.get("properties", {}).get("delivery_speed")
    assert speed, "input_schema needs a property named delivery_speed."
    assert sorted(speed.get("enum", [])) == ["express", "standard"], "List the allowed values under 'enum', as in the Section 2 reading."
    assert schema.get("required") == ["delivery_speed"], "List delivery_speed under 'required'."


def test_express():
    """'express' in the question becomes the input"""
    got = _input("How much is express delivery?")
    assert got == [("get_delivery_price", {"delivery_speed": "express"})], f"Got: {got}"


def test_missing():
    """With no speed given, the model asks instead of calling"""
    got = _input("What does delivery cost?")
    assert got == [], f"Got: {got}"
