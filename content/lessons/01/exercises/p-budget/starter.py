import json

import shop

MAX_LOOKUPS = 3


def results_for(calls):
    """Return one tool_result per call, but do at most MAX_LOOKUPS lookups.

    Calls beyond the limit still need a result: an error explaining the limit.
    Asking for the same order twice must not cost a second lookup.
    An order that does not exist gives an error result, as in Section 4.
    """
    ...


if __name__ == "__main__":
    from sim_model import call
    calls = [call("get_order", {"order_id": n}, f"c{n}") for n in (1001, 1042, 1055, 1077)]
    for r in results_for(calls):
        print(r)
