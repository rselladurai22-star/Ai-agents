"""The shop's order system.

A pretend business system. Your code calls it; the model never can.
"""

_RECORDS = {
    1001: {"order_id": 1001, "customer_id": "C-1", "status": "processing", "eta": "2027-03-20", "items": ["desk lamp"], "address": "12 Mill Lane", "card_last4": "4417"},
    1042: {"order_id": 1042, "customer_id": "C-1", "status": "shipped", "eta": "2027-03-14", "items": ["office chair"], "address": "12 Mill Lane", "card_last4": "4417"},
    1055: {"order_id": 1055, "customer_id": "C-1", "status": "cancelled", "eta": "none", "items": ["mouse pad"], "address": "12 Mill Lane", "card_last4": "4417"},
    1077: {"order_id": 1077, "customer_id": "C-2", "status": "delivered", "eta": "2027-03-02", "items": ["monitor"], "address": "12 Mill Lane", "card_last4": "4417"},
}

_down = False


class ServiceUnavailable(Exception):
    """The service did not answer."""


def find_order(order_id):
    """Return the order as a dictionary, or None if there is no such order.

    order_id must be an integer, for example 1042.
    Raises ServiceUnavailable when the service is down.
    """
    if _down:
        raise ServiceUnavailable("connect timeout to orders-db-01.internal:5432")
    record = _RECORDS.get(order_id)
    return dict(record) if record else None


def set_outage(down):
    """Switch the simulated outage on or off."""
    global _down
    _down = down


def reset():
    set_outage(False)
