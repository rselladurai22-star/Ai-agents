from sim_model import SimModel

ORDER_TOOL = {
    "name": "get_order",
    "description": (
        "Look up one shop order by its number. Returns its status and expected delivery date. "
        "Use it when a customer asks where an order is, when it will arrive, or whether it shipped."
    ),
    "input_schema": {
        "type": "object",
        "properties": {
            "order_id": {"type": "integer", "description": "The order number, for example 1042"},
        },
        "required": ["order_id"],
    },
}


def first_move(model, question):
    """Offer the tool, then report what the model decided to do."""
    response = model.create(tools=[ORDER_TOOL], messages=[{"role": "user", "content": question}])
    for block in response["content"]:
        if block["type"] == "tool_use":
            return {"tool": block["name"], "input": block["input"]}
    return {"text": " ".join(b["text"] for b in response["content"] if b["type"] == "text")}


if __name__ == "__main__":
    for q in ("Where is order 1042?", "Hello!"):
        print(q, "->", first_move(SimModel(), q))
