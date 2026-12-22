import json

import shop
from sim_model import SimModel

ORDER_TOOL = {
    "name": "get_order",
    "description": "Look up the status and arrival date of one order by its number.",
    "input_schema": {
        "type": "object",
        "properties": {"order_id": {"type": "integer", "description": "For example 1042"}},
        "required": ["order_id"],
    },
}


def text_of(response):
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


def ask(model, question):
    messages = [{"role": "user", "content": question}]
    response = model.create(tools=[ORDER_TOOL], messages=messages)
    if response["stop_reason"] != "tool_use":
        return text_of(response)

    # The model has asked for a tool. Finish the round trip:
    # 1. Append the model's whole reply to messages, with role "assistant".
    # 2. For each tool_use block, call shop.find_order(...) and build a
    #    tool_result block: type, tool_use_id, content (JSON text).
    #    Send only status and eta. The record holds private fields.
    # 3. Append ONE user message whose content is the list of results.
    # 4. Call the model again with the same tools, and return its text.
    ...


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
