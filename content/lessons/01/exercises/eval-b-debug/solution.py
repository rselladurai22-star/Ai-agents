import json

import library
from sim_model import SimModel

TOOL = {
    "name": "get_loan",
    "description": "Look up one loan by its number and return its title and when it is due.",
    "input_schema": {
        "type": "object",
        "properties": {"loan_id": {"type": "integer"}},
        "required": ["loan_id"],
    },
}


def lookup(block, member_id):
    record = library.find_loan(block["input"]["loan_id"])
    if record is None or record["member_id"] != member_id:
        return {"type": "tool_result", "tool_use_id": block["id"], "content": "No such loan.", "is_error": True}
    return {"type": "tool_result", "tool_use_id": block["id"],
            "content": json.dumps({"title": record["title"], "due_date": record["due_date"]})}


def ask(model, question, member_id, messages=None):
    """Pass messages to continue an earlier conversation."""
    if messages is None:
        messages = []
    messages.append({"role": "user", "content": question})
    response = model.create(tools=[TOOL], messages=messages)
    messages.append({"role": "assistant", "content": response["content"]})
    calls = [b for b in response["content"] if b["type"] == "tool_use"]
    if calls:
        messages.append({"role": "user", "content": [lookup(c, member_id) for c in calls]})
        response = model.create(tools=[TOOL], messages=messages)
        messages.append({"role": "assistant", "content": response["content"]})
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    model = SimModel()
    print(ask(model, "When is loan 301 due?", "M-4"))
    print(ask(model, "When is loan 415 due?", "M-6"))
    print("Messages sent per request:", [len(r["messages"]) for r in model.requests])
