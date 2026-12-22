from sim_model import SimModel

TOOL = {
    "name": "get_order_status",
    "description": (
        "Look up the delivery status of one order: whether it has shipped and when it will arrive. "
        "Needs the order number. Not for general shop questions."
    ),
    "input_schema": {
        "type": "object",
        "properties": {"order_id": {"type": "integer", "description": "The order number, for example 1042"}},
        "required": ["order_id"],
    },
}


def chosen(model, question):
    response = model.create(tools=[TOOL], messages=[{"role": "user", "content": question}])
    return [b["input"] for b in response["content"] if b["type"] == "tool_use"]


if __name__ == "__main__":
    for q in ("Where is order 1042?", "Has 1042 shipped yet?", "What is your refund policy?"):
        print(q, "->", chosen(SimModel(), q))
