import json

import shop


def get_order(order_id):
    order = shop.find_order(order_id)
    return {"status": order["status"], "eta": order["eta"]}


def get_delivery_price(delivery_speed):
    return {"pounds": {"standard": 3, "express": 8}[delivery_speed]}


TOOLS = {"get_order": get_order, "get_delivery_price": get_delivery_price}


def run_tool(block):
    """Run the tool a tool_use block asks for. Return a tool_result block."""
    result = {"type": "tool_result", "tool_use_id": block["id"]}
    function = ___   # find it by name, or None
    if function is None:
        return {**result, "content": f"Unknown tool: {block['name']}", "is_error": True}
    return {**result, "content": json.dumps(___   # call it with the inputs)}


if __name__ == "__main__":
    print(run_tool({"type": "tool_use", "id": "call_1", "name": "get_order", "input": {"order_id": 1042}}))
    print(run_tool({"type": "tool_use", "id": "call_2", "name": "delete_order", "input": {}}))
