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


def look_up(order_id):
    """Return (data, ok). A lookup that fails must still give the model a result."""
    try:
        order = shop.find_order(order_id)
    except shop.ServiceUnavailable:
        return {"error": "The order system is unavailable. Try again later."}, False
    if order is None:
        return {"error": "No order was found with that number."}, False
    return {"status": order["status"], "eta": order["eta"]}, True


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
                data, ok = look_up(c["input"]["order_id"])
                results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data), "is_error": not ok})
            self.history.append({"role": "user", "content": results})
            response = self.model.create(tools=[TOOL], messages=self.history)
            self.history.append({"role": "assistant", "content": response["content"]})
        return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    chat = Chat(SimModel())
    print(chat.ask("Where is order 1042?"))
    print(chat.ask("Thanks! And order 1001?"))
