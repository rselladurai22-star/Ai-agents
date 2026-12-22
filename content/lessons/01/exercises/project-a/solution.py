"""Order status assistant."""
import json
import re

import shop
from sim_model import SimModel

SYSTEM = "You are a shop assistant. Use the tools for facts about orders. Do not guess."

TOOLS = [
    {
        "name": "get_order",
        "description": "Look up one order by its number. Returns its status and arrival date. Use it when a customer asks where an order is.",
        "input_schema": {
            "type": "object",
            "properties": {"order_id": {"type": "integer", "description": "For example 1042"}},
            "required": ["order_id"],
        },
    },
]


def parse_id(raw):
    """Accept 1042, "1042" or "ORD-1042". Return an integer, or None."""
    if isinstance(raw, int) and not isinstance(raw, bool):
        return raw if raw > 0 else None
    # At most 12 digits: converting thousands of them raises an error.
    match = re.fullmatch(r"(?:ORD-)?([0-9]{1,12})", raw.strip(), re.IGNORECASE) if isinstance(raw, str) else None
    return int(match[1]) if match else None


def get_order(inputs, customer_id):
    """Return (data, ok). Never raises for expected problems."""
    order_id = parse_id(inputs.get("order_id"))
    if order_id is None:
        return {"error": "That is not a valid order number.", "reason": "invalid"}, False
    record = shop.find_order(order_id)
    # Same message for "missing" and "not yours", so nothing leaks.
    if record is None or record["customer_id"] != customer_id:
        return {"error": "No order was found with that number.", "reason": "not_found"}, False
    return {k: record[k] for k in ("status", "eta")}, True


def run_tool(block, customer_id):
    try:
        if block["name"] == "get_order":
            return get_order(block["input"], customer_id)
        return {"error": f"There is no tool called {block['name']}.", "reason": "unknown_tool"}, False
    except shop.ServiceUnavailable:
        return {"error": "The order system is unavailable. Please try again later.", "reason": "unavailable"}, False


def answer(model, question, customer_id):
    trace = [{"step": "question", "text": question}]
    messages = [{"role": "user", "content": question}]
    response = model.create(system=SYSTEM, tools=TOOLS, messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        results = []
        for c in calls:
            trace.append({"step": "tool_call", "id": c["id"], "name": c["name"], "input": c["input"]})
            data, ok = run_tool(c, customer_id)
            trace.append({"step": "tool_result", "id": c["id"], "ok": ok, "content": data})
            results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data), "is_error": not ok})
        messages += [{"role": "assistant", "content": response["content"]}, {"role": "user", "content": results}]
        response = model.create(system=SYSTEM, tools=TOOLS, messages=messages)
    text = " ".join(b["text"] for b in response["content"] if b["type"] == "text")
    trace.append({"step": "answer", "text": text})
    return {"text": text, "trace": trace}


if __name__ == "__main__":
    for q in ("Where is order 1042?", "Where is order 9999?", "Where is order 1077?", "Hello!"):
        print(q, "->", answer(SimModel(), q, "C-1")["text"])
