import json

import shop
from sim_model import SimModel

TOOL = {"name": "get_order", "description": "Look up the status and arrival date of one order by its number.",
        "input_schema": {"type": "object", "properties": {"order_id": {"type": "integer"}}, "required": ["order_id"]}}


def look_up(order_id):
    """Return (data, ok). A lookup that fails must still give the model a result."""
    try:
        order = shop.find_order(order_id)
    except shop.ServiceUnavailable:
        return {"error": "The order system is unavailable. Try again later."}, False
    if order is None:
        return {"error": "No order was found with that number."}, False
    return {"status": order["status"], "eta": order["eta"]}, True


class Conversation:
    """Remembers everything said so far, across several questions."""

    def __init__(self, model):
        self.model = model
        self.messages = []

    def _send(self, content):
        self.messages.append({"role": "user", "content": content})
        response = self.model.create(tools=[TOOL], messages=self.messages)
        self.messages.append({"role": "assistant", "content": response["content"]})
        return response

    def ask(self, question):
        response = self._send(question)
        calls = [b for b in response["content"] if b["type"] == "tool_use"]
        if calls:
            results = []
            for c in calls:
                data, ok = look_up(c["input"]["order_id"])
                results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data), "is_error": not ok})
            response = self._send(results)
        return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    chat = Conversation(SimModel())
    print(chat.ask("Hello!"))
    print(chat.ask("Where is order 1042?"))
    print(chat.ask("And order 1001?"))
