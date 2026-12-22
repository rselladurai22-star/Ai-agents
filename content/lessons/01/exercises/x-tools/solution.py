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


def all_moves(model, question):
    """Offer the tool, then report every request the model made."""
    response = model.create(tools=[ORDER_TOOL], messages=[{"role": "user", "content": question}])
    return [{"tool": b["name"], "input": b["input"]} for b in response["content"] if b["type"] == "tool_use"]


if __name__ == "__main__":
    for q in ("Where are orders 1001 and 1042?", "Hello!"):
        print(q, "->", all_moves(SimModel(), q))
