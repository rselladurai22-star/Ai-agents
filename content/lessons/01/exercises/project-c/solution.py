"""Parcel tracker."""
import json
import re

import parcels
from sim_model import SimModel

SYSTEM = "You help customers track parcels. Use the tools for facts. Do not guess."

TOOLS = [
    {
        "name": "get_parcel",
        "description": "Track one parcel by its number. Returns its status and where it was last scanned.",
        "input_schema": {
            "type": "object",
            "properties": {"parcel_id": {"type": "string", "description": "For example PK-501"}},
            "required": ["parcel_id"],
        },
    },
    {
        "name": "get_sending_price",
        "description": "Get the price of sending a parcel. Use it when a customer asks how much it costs to send one.",
        "input_schema": {
            "type": "object",
            "properties": {"size": {"type": "string", "enum": ["small", "medium", "large"]}},
            "required": ["size"],
        },
    },
]


def parse_id(raw):
    """Accept "PK-17", "pk-17" or 17. Return text such as "PK-17", or None."""
    if isinstance(raw, bool) or not isinstance(raw, (int, str)):
        return None
    match = re.fullmatch(r"(?:PK-)?([0-9]+)", str(raw).strip(), re.IGNORECASE)
    return f"PK-{match[1]}" if match else None


def get_parcel(inputs, customer_id):
    """Return (data, ok). Never raises for expected problems."""
    parcel_id = parse_id(inputs.get("parcel_id"))
    if parcel_id is None:
        return {"error": "That is not a valid parcel number.", "reason": "invalid"}, False
    record = parcels.find_parcel(parcel_id)
    # Same message for "missing" and "not yours", so nothing leaks.
    if record is None or record["customer_id"] != customer_id:
        return {"error": "No parcel was found with that number.", "reason": "not_found"}, False
    return {k: record[k] for k in ("status", "last_scan")}, True


def get_sending_price(inputs):
    size = inputs.get("size")
    if size not in ("small", "medium", "large"):
        return {"error": "size must be small, medium or large.", "reason": "invalid"}, False
    return {"price": parcels.sending_price(size)}, True


def run_tool(block, customer_id):
    try:
        if block["name"] == "get_parcel":
            return get_parcel(block["input"], customer_id)
        if block["name"] == "get_sending_price":
            return get_sending_price(block["input"])
        return {"error": f"There is no tool called {block['name']}.", "reason": "unknown_tool"}, False
    except parcels.ServiceUnavailable:
        return {"error": "The parcel system is unavailable. Please try again later.", "reason": "unavailable"}, False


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
    for q in ("Where is parcel PK-501?", "How much is it to send a small one?", "Where is parcel PK-777?", "Hello!"):
        print(q, "->", answer(SimModel(), q, "C-5")["text"])
