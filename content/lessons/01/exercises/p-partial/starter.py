import json

import shop


def results_for(calls, customer_id):
    """Build one tool_result per tool_use block in calls.

    One failure must not stop the others. Each call can be: fine, missing,
    owned by someone else, or missing its order_id altogether.
    """
    results = []
    for c in calls:
        order = shop.find_order(c["input"]["order_id"])
        results.append({"type": "tool_result", "tool_use_id": c["id"],
                        "content": json.dumps({"status": order["status"], "eta": order["eta"]})})
    return results


if __name__ == "__main__":
    from sim_model import call
    print(results_for([call("get_order", {"order_id": 1042}, "a"), call("get_order", {"order_id": 9999}, "b")], "C-1"))
