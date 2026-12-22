import json

import hotel
from sim_model import SimModel

TOOL = {
    "name": "get_booking",
    "description": "Look up one booking by its number and return its details.",
    "input_schema": {
        "type": "object",
        "properties": {"booking_id": {"type": "integer"}},
        "required": ["booking_id"],
    },
}


class Assistant:
    def __init__(self, model, guest_id):
        self.model = model
        self.guest_id = guest_id
        self.cache = {}

    def lookup(self, block):
        key = (block["name"], json.dumps(block["input"], sort_keys=True))
        if key not in self.cache:
            record = hotel.find_booking(block["input"]["booking_id"])
            if record is None or record["guest_id"] != self.guest_id:
                return {"type": "tool_result", "tool_use_id": block["id"], "content": "No such booking.", "is_error": True}
            self.cache[key] = json.dumps({"room_type": record["room_type"], "nights": record["nights"]})
        return {"type": "tool_result", "tool_use_id": block["id"], "content": self.cache[key]}

    def ask(self, question):
        messages = [{"role": "user", "content": question}]
        response = self.model.create(tools=[TOOL], messages=messages)
        calls = [b for b in response["content"] if b["type"] == "tool_use"]
        if calls:
            messages += [{"role": "assistant", "content": response["content"]},
                         {"role": "user", "content": [self.lookup(c) for c in calls]}]
            response = self.model.create(tools=[TOOL], messages=messages)
        return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    desk = Assistant(SimModel(), "G-1")
    print(desk.ask("Show me booking 501"))
    print(desk.ask("Show me booking 502"))
