"""Order status assistant. Fill in each TODO, running the file as you go."""
import json
import re

import shop
from sim_model import SimModel

SYSTEM = "You are a shop assistant. Use the tools for facts about orders. Do not guess."

TOOLS = [
    # TODO 1: define get_order (Section 2)
]


def parse_id(raw):
    """Accept 1042, "1042" or "ORD-1042". Return an integer, or None."""
    # TODO 2 (Section 4)


def get_order(inputs, customer_id):
    """Return (data, ok). Handle a bad number, a missing order and someone else's order."""
    # TODO 3 (Section 4). Send back only status and eta.
    return {"error": "Not written yet."}, False


def run_tool(block, customer_id):
    """Choose the function by block["name"]. Handle unknown tools and outages."""
    # TODO 4 (Sections 3 and 4)
    return get_order(block["input"], customer_id)


def answer(model, question, customer_id):
    """Return {"text": ..., "trace": [...]}, using the trace steps from Section 5."""
    trace = [{"step": "question", "text": question}]
    messages = [{"role": "user", "content": question}]
    response = model.create(system=SYSTEM, tools=TOOLS, messages=messages)
    # TODO 5: complete the round trip and record every step
    text = " ".join(b["text"] for b in response["content"] if b["type"] == "text")
    return {"text": text, "trace": trace}


if __name__ == "__main__":
    for q in ("Where is order 1042?", "Where is order 9999?", "Where is order 1077?", "Hello!"):
        print(q, "->", answer(SimModel(), q, "C-1")["text"])
