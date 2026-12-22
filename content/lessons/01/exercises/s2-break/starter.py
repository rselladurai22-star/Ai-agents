from sim_model import SimModel

# The customer asks about order 1042 and the assistant never looks it up.
TOOL = {
    "name": "lookup",
    "description": "Gets data.",
    "input_schema": {
        "type": "object",
        "properties": {"id": {"type": "integer"}},
        "required": ["id"],
    },
}


def chosen(model, question):
    response = model.create(tools=[TOOL], messages=[{"role": "user", "content": question}])
    return [b["input"] for b in response["content"] if b["type"] == "tool_use"]


if __name__ == "__main__":
    for q in ("Where is order 1042?", "Has 1042 shipped yet?", "What is your refund policy?"):
        print(q, "->", chosen(SimModel(), q))
