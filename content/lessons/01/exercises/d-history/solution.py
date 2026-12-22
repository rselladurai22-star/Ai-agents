import json

import shop
from sim_model import SimModel

TOOL = {
    "name": "get_order",
    "description": "Look up the status and arrival date of one order by its number.",
    "input_schema": {
        "type": "object",
        "properties": {"order_id": {"type": "integer"}},
        "required": ["order_id"],
    },
}


class Chat:
    def __init__(self, model):
        self.model = model
        self.history = []

    def ask(self, question):
        self.history.append({"role": "user", "content": question})
        response = self.model.create(tools=[TOOL], messages=self.history)
        self.history.append({"role": "assistant", "content": response["content"]})
        calls = [b for b in response["content"] if b["type"] == "tool_use"]
        if calls:
            results = []
            for c in calls:
                order = shop.find_order(c["input"]["order_id"])
                data = {"status": order["status"], "eta": order["eta"]} if order else {"error": "No such order."}
                results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data)})
            self.history.append({"role": "user", "content": results})
            response = self.model.create(tools=[TOOL], messages=self.history)
            self.history.append({"role": "assistant", "content": response["content"]})
        return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    chat = Chat(SimModel())
    print(chat.ask("Where is order 1042?"))
    print(chat.ask("Thanks! And order 1001?"))
