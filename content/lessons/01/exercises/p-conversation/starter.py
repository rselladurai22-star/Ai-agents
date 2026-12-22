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

    def ask(self, question):
        """Add the question, complete any tool round trip, return the text.

        Everything must end up in self.messages, including the final answer.
        A missing order or an outage must not stop the next question from working.
        """
        ...


if __name__ == "__main__":
    chat = Conversation(SimModel())
    print(chat.ask("Hello!"))
    print(chat.ask("Where is order 1042?"))
    print(chat.ask("And order 1001?"))
