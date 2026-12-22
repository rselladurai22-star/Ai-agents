import json

import shop
from sim_model import SimModel

ORDER_TOOL = {
    "name": "get_order",
    "description": "Look up the status and arrival date of one order by its number.",
    "input_schema": {
        "type": "object",
        "properties": {"order_id": {"type": "integer"}},
        "required": ["order_id"],
    },
}


def lookup(tool_use):
    """Return the tool_result block for one request."""
    order = shop.find_order(tool_use["input"]["order_id"]) or {}
    content = {k: order[k] for k in ("status", "eta") if k in order}
    return {"type": "tool_result", "tool_use_id": tool_use["id"], "content": json.dumps(content)}


def ask(model, question):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=[ORDER_TOOL], messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        messages += [{"role": "assistant", "content": response["content"]},
                     {"role": "user", "content": [lookup(c) for c in calls]}]
        response = model.create(tools=[ORDER_TOOL], messages=messages)
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 9999?"))      # there is no order 9999
    shop.set_outage(True)
    print(ask(SimModel(), "Where is order 1042?"))      # the service is down
