from sim_model import SimModel

ORDER_TOOL = {
    "name": "get_order",
    "description": (
        ___   # what it returns, and when to use it
    ),
    "input_schema": {
        "type": "object",
        "properties": {
            "order_id": {"type": "integer", "description": "The order number, for example 1042"},
        },
        "required": ___,
    },
}


def first_move(model, question):
    """Offer the tool, then report what the model decided to do."""
    response = model.create(tools=[ORDER_TOOL], messages=[{"role": "user", "content": question}])
    for block in response["content"]:
        if block["type"] == "tool_use":
            return {"tool": ___, "input": ___}
    return {"text": " ".join(b["text"] for b in response["content"] if b["type"] == "text")}


if __name__ == "__main__":
    for q in ("Where is order 1042?", "Hello!"):
        print(q, "->", first_move(SimModel(), q))
