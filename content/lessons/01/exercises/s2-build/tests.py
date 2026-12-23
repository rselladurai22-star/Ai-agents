import your_code as m
from sim_model import SimModel


def test_schema():
    """order_id is a required integer with a description"""
    schema = m.ORDER_TOOL["input_schema"]
    prop = schema["properties"].get("order_id")
    assert prop, "There is no order_id property."
    assert prop.get("type") == "integer", f"order_id has type {prop.get('type')!r}."
    assert prop.get("description"), "Describe order_id, ideally with an example."
    assert schema.get("required") == ["order_id"], "Mark order_id as required."


def test_offered():
    """The tool is sent with the request"""
    model = SimModel()
    m.first_move(model, "Hello")
    assert [t["name"] for t in model.requests[0]["tools"]] == ["get_order"], "The model can only ask for tools you send."


def test_called():
    """An order question makes the model ask for the tool"""
    move = m.first_move(SimModel(), "Where is order 1042?")
    assert move == {"tool": "get_order", "input": {"order_id": 1042}}, f"Got: {move!r}"


def test_customer_words():
    """It is also chosen when the customer never says 'order'"""
    move = m.first_move(SimModel(), "When will 1042 arrive?")
    assert move and move.get("tool") == "get_order", "Put the words customers use, such as 'arrive', in the description. Everything from 'Not for' to the end is left out, so put that last."


def test_greeting():
    """A greeting gets text, not a lookup"""
    move = m.first_move(SimModel(), "Hello!")
    assert move and "text" in move and "tool" not in move, f"Got: {move!r}"
