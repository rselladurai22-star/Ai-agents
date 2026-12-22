import json

import shop

MAX_LOOKUPS = 3


def results_for(calls):
    """Return one tool_result per call, but do at most MAX_LOOKUPS lookups."""
    seen, results = {}, []
    for c in calls:
        order_id = c["input"]["order_id"]
        if ___:   # not looked up yet
            if ___:   # the limit is reached
                results.append({"type": "tool_result", "tool_use_id": c["id"], "is_error": True,
                                "content": f"Limit of {MAX_LOOKUPS} lookups per question reached."})
                continue
            o = shop.find_order(order_id)
            seen[order_id] = {"status": o["status"], "eta": o["eta"]} if o else {"error": "No such order."}
        data = seen[order_id]
        results.append({"type": "tool_result", "tool_use_id": c["id"], "content": json.dumps(data), "is_error": "error" in data})
    return results


if __name__ == "__main__":
    from sim_model import call
    calls = [call("get_order", {"order_id": n}, f"c{n}") for n in (1001, 1042, 1055, 1077)]
    for r in results_for(calls):
        print(r)
