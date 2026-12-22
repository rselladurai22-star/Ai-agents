import json

import shop


def get_order(order_id):
    order = shop.find_order(order_id)
    return {"status": order["status"], "eta": order["eta"]}


def get_delivery_price(delivery_speed):
    return {"pounds": {"standard": 3, "express": 8}[delivery_speed]}


# Map each tool name to the function that does the work.
TOOLS = {}


def run_tool(block):
    """Run the tool a tool_use block asks for. Return a tool_result block.

    If the name is not in TOOLS, return a result with "is_error": True and
    content that names the unknown tool. Do not raise.
    """
    ...


if __name__ == "__main__":
    print(run_tool({"type": "tool_use", "id": "call_1", "name": "get_order", "input": {"order_id": 1042}}))
    print(run_tool({"type": "tool_use", "id": "call_2", "name": "delete_order", "input": {}}))
