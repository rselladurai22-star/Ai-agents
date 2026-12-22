import json

import library
from sim_model import SimModel

TOOLS = [
    {
        "name": "get_loan",
        "description": "Look up one loan by its number and return its details.",
        "input_schema": {
            "type": "object",
            "properties": {"loan_id": {"type": "integer", "description": "For example 301"}},
            "required": ["loan_id"],
        },
    },
]


class Problem(Exception):
    """Something the user can be told about."""


def get_loan(inputs, member_id):
    record = library.find_loan(inputs.get("loan_id"))
    if record is None or record["member_id"] != member_id:
        raise Problem("No loan was found with that number.")
    return {k: record[k] for k in ("title", "due_date")}


HANDLERS = {"get_loan": get_loan}


def run_tool(block, member_id):
    """Return a tool_result. Raise Problem for anything the user can be told about."""
    try:
        handler = HANDLERS.get(block["name"])
        if handler is None:
            raise Problem(f"Unknown tool: {block['name']}")
        data, failed = handler(block["input"], member_id), False
    except Problem as exc:
        data, failed = {"error": str(exc)}, True
    except library.ServiceUnavailable:
        data, failed = {"error": "That information is unavailable right now."}, True
    return {"type": "tool_result", "tool_use_id": block["id"], "content": json.dumps(data), "is_error": failed}


def answer(model, question, member_id):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=TOOLS, messages=messages)
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        messages += [{"role": "assistant", "content": response["content"]},
                     {"role": "user", "content": [run_tool(c, member_id) for c in calls]}]
        response = model.create(tools=TOOLS, messages=messages)
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    for q in ('When is loan 301 due?', 'What is the fine for a late film?'):
        print(q, "->", answer(SimModel(), q, 'M-4'))
