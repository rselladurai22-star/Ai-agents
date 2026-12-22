import json

import shop


def results_for(calls, customer_id):
    """Build one tool_result per tool_use block in calls."""
    results = []
    for c in calls:
        order = shop.find_order(c["input"].get("order_id"))
        ok = order is not None and order["customer_id"] == customer_id
        data = {"status": order["status"], "eta": order["eta"]} if ok else {"error": "No order was found with that number."}
        results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data), "is_error": not ok})
    return results


if __name__ == "__main__":
    from sim_model import call
    print(results_for([call("get_order", {"order_id": 1042}, "a"), call("get_order", {"order_id": 9999}, "b")], "C-1"))
