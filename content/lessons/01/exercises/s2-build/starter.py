from sim_model import SimModel

ORDER_TOOL = {
    "name": "get_order",
    # Say what it returns and when to use it, in the words customers use.
    "description": "",
    "input_schema": {
        "type": "object",
        "properties": {
            # One property: order_id, an integer, with a short description.
        },
        "required": [],
    },
}


def first_move(model, question):
    """Offer the tool, then report what the model decided to do.

    Return {"tool": name, "input": {...}} if it asked for a tool,
    otherwise {"text": "..."}.
    """
    ...


if __name__ == "__main__":
    for q in ("Where is order 1042?", "Hello!"):
        print(q, "->", first_move(SimModel(), q))
