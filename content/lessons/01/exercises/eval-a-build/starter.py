import json

import hotel
from sim_model import SimModel

TOOLS = [
    {
        "name": "get_booking",
        "description": "Look up one booking by its number and return its details.",
        "input_schema": {
            "type": "object",
            "properties": {"booking_id": {"type": "integer", "description": "For example 501"}},
            "required": ["booking_id"],
        },
    },
]


class Problem(Exception):
    """Something the user can be told about."""


def get_booking(inputs, guest_id):
    record = hotel.find_booking(inputs.get("booking_id"))
    if record is None or record["guest_id"] != guest_id:
        raise Problem("No booking was found with that number.")
    return {k: record[k] for k in ("room_type", "check_in", "nights")}


HANDLERS = {"get_booking": get_booking}


def run_tool(block, guest_id):
    """Return a tool_result. Raise Problem for anything the user can be told about."""
    try:
        handler = HANDLERS.get(block["name"])
        if handler is None:
            raise Problem(f"Unknown tool: {block['name']}")
        data, failed = handler(block["input"], guest_id), False
    except Problem as exc:
        data, failed = {"error": str(exc)}, True
    except hotel.ServiceUnavailable:
        data, failed = {"error": "That information is unavailable right now."}, True
    return {"type": "tool_result", "tool_use_id": block["id"], "content": json.dumps(data), "is_error": failed}


def answer(model, question, guest_id):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=TOOLS, messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        messages += [{"role": "assistant", "content": response["content"]},
                     {"role": "user", "content": [run_tool(c, guest_id) for c in calls]}]
        response = model.create(tools=TOOLS, messages=messages)
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    for q in ('Show me booking 501', 'How much is a double room?'):
        print(q, "->", answer(SimModel(), q, 'G-1'))
