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


def ask(model, question):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=[ORDER_TOOL], messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        # Look the orders up in number order, because the database prefers it.
        numbers = sorted(c["input"]["order_id"] for c in calls)
        orders = [shop.find_order(n) for n in numbers]
        results = [
            {"type": "tool_result", "tool_use_id": c["id"],
             "content": json.dumps({"status": o["status"], "eta": o["eta"]})}
            for c, o in zip(calls, orders)
        ]
        messages += [{"role": "assistant", "content": response["content"]},
                     {"role": "user", "content": results}]
        response = model.create(tools=[ORDER_TOOL], messages=messages)
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    # Order 1042 is shipped. Order 1001 is processing.
    print(ask(SimModel(), "Where are orders 1001 and 1042?"))
    print(ask(SimModel(), "Where are orders 1042 and 1001?"))
