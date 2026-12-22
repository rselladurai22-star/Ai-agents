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
    {
        "name": "get_room_price",
        "description": "Get the price per night of a room, in pounds. Use it when a guest asks how much a room costs.",
        "input_schema": {
            "type": "object",
            "properties": {"room_type": {"type": "string", "enum": ["single", "double", "suite"]}},
            "required": ["room_type"],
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


def get_room_price(inputs, guest_id):
    room_type = inputs.get("room_type")
    if room_type not in ["single", "double", "suite"]:
        raise Problem("Choose one of: single, double, suite.")
    return {"room_type": room_type, "pounds": hotel.room_price_pence(room_type) / 100}


HANDLERS = {"get_booking": get_booking, "get_room_price": get_room_price}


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
