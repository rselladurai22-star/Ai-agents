import json

import shop
from sim_model import SimModel

ORDER_TOOL = {
    "name": "get_order",
    "description": "Look up the status and arrival date of one order by its number.",
    "input_schema": {
        "type": "object",
        "properties": {"order_id": {"type": "integer", "description": "For example 1042"}},
        "required": ["order_id"],
    },
}


def text_of(response):
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


def ask(model, question):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=[ORDER_TOOL], messages=messages)
    if response["stop_reason"] != "tool_use":
        return {"text": text_of(response), "requests": 1, "lookups": 0}

    messages.append({"role": "assistant", "content": response["content"]})
    results = []
    for block in response["content"]:
        if block["type"] == "tool_use":
            order = shop.find_order(block["input"]["order_id"])
            results.append({
                "type": "tool_result",
                "tool_use_id": block["id"],
                "content": json.dumps({"status": order["status"], "eta": order["eta"]}),
            })
    messages.append({"role": "user", "content": results})
    final = model.create(tools=[ORDER_TOOL], messages=messages)
    return {"text": text_of(final), "requests": 2, "lookups": len(results)}


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
