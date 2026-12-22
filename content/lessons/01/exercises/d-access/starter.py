import json

import shop
from sim_model import SimModel

TOOL = {
    "name": "get_order",
    "description": "Look up the status and arrival date of one order by its number.",
    "input_schema": {
        "type": "object",
        "properties": {
            "order_id": {"type": "integer"},
            "customer_id": {"type": "string", "description": "The customer's id, if they mention it"},
        },
        "required": ["order_id"],
    },
}


def run_tool(block, session_customer):
    order = shop.find_order(block["input"]["order_id"])
    customer = block["input"].get("customer_id", session_customer)
    if order is None or order["customer_id"] != customer:
        return {"type": "tool_result", "tool_use_id": block["id"], "content": "No such order.", "is_error": True}
    return {"type": "tool_result", "tool_use_id": block["id"],
            "content": json.dumps({"status": order["status"], "eta": order["eta"]})}


def ask(model, question, session_customer):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=[TOOL], messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        messages += [{"role": "assistant", "content": response["content"]},
                     {"role": "user", "content": [run_tool(c, session_customer) for c in calls]}]
        response = model.create(tools=[TOOL], messages=messages)
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    # The person signed in is C-1. Order 1077 belongs to C-2.
    print(ask(SimModel(), "Where is order 1077?", "C-1"))
