import json

import shop
from sim_model import SimModel

TOOL = {"name": "get_order", "description": "Look up the status and arrival date of one order by its number.",
        "input_schema": {"type": "object", "properties": {"order_id": {"type": "integer"}}, "required": ["order_id"]}}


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
                o = shop.find_order(c["input"]["order_id"])
                data = {"status": o["status"], "eta": o["eta"]} if o else {"error": "No such order."}
                results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data)})
            response = self._send(results)
        return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    chat = Conversation(SimModel())
    print(chat.ask("Hello!"))
    print(chat.ask("Where is order 1042?"))
    print(chat.ask("And order 1001?"))
