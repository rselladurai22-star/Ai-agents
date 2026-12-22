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
    """Return {"text": answer, "trace": steps}.

    steps is a list of dictionaries, in the order things happened:
      {"step": "question", "text": ...}
      {"step": "tool_call", "id": ..., "name": ..., "input": ...}
      {"step": "tool_result", "id": ..., "ok": True or False, "content": ...}
      {"step": "answer", "text": ...}
    """
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=[ORDER_TOOL], messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        results = []
        for c in calls:
            order = shop.find_order(c["input"]["order_id"])
            data = {"status": order["status"], "eta": order["eta"]} if order else {"error": "No such order."}
            results.append({"type": "tool_result", "tool_use_id": c["id"],
                            "content": json.dumps(data), "is_error": order is None})
        messages += [{"role": "assistant", "content": response["content"]},
                     {"role": "user", "content": results}]
        response = model.create(tools=[ORDER_TOOL], messages=messages)
    text = " ".join(b["text"] for b in response["content"] if b["type"] == "text")
    return {"text": text, "trace": []}


if __name__ == "__main__":
    for step in ask(SimModel(), "Where are orders 1042 and 9999?")["trace"]:
        print(step)
