import json

import shop
from sim_model import SimModel

TOOL = {
    "name": "get_order",
    "description": "Look up the status and arrival date of one order by its number.",
    "input_schema": {
        "type": "object",
        "properties": {"order_id": {"type": "integer"}},
        "required": ["order_id"],
    },
}


def run_tool(block):
    order = shop.find_order(block["input"].get("id", 1001))
    if order is None:
        return {"type": "tool_result", "tool_use_id": block["id"], "content": "No such order.", "is_error": True}
    return {"type": "tool_result", "tool_use_id": block["id"],
            "content": json.dumps({"status": order["status"], "eta": order["eta"]})}


def ask(model, question):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=[TOOL], messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        messages += [{"role": "assistant", "content": response["content"]},
                     {"role": "user", "content": [run_tool(c) for c in calls]}]
        response = model.create(tools=[TOOL], messages=messages)
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    for n in (1042, 1077, 9999):
        print(ask(SimModel(), f"Where is order {n}?"))
