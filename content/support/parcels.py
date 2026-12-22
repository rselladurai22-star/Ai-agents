"""The courier's parcel tracking system.

A pretend business system. Your code calls it; the model never can.
"""

_RECORDS = {
    "PK-501": {"parcel_id": "PK-501", "customer_id": "C-5", "status": "in transit", "last_scan": "Leeds depot", "recipient_phone": "0700 900 123"},
    "PK-502": {"parcel_id": "PK-502", "customer_id": "C-5", "status": "held at customs", "last_scan": "Dover", "recipient_phone": "0700 900 123"},
    "PK-777": {"parcel_id": "PK-777", "customer_id": "C-9", "status": "delivered", "last_scan": "front door", "recipient_phone": "0700 900 123"},
}

_PRICES = {"small": "3.20 pounds", "medium": "5.90 pounds", "large": "11.40 pounds"}

_down = False


class ServiceUnavailable(Exception):
    """The service did not answer."""


def find_parcel(parcel_id):
    """Return the parcel as a dictionary, or None if there is no such parcel.

    parcel_id must be text in the form PK-<number>, for example "PK-501".
    Raises ServiceUnavailable when the service is down.
    """
    if _down:
        raise ServiceUnavailable("connect timeout to parcels-db-01.internal:5432")
    record = _RECORDS.get(parcel_id)
    return dict(record) if record else None


def sending_price(size):
    """Return the price of sending a "small", "medium" or "large" parcel. KeyError otherwise."""
    if _down:
        raise ServiceUnavailable("connect timeout to prices-db-01.internal:5432")
    return _PRICES[size]


def set_outage(down):
    """Switch the simulated outage on or off."""
    global _down
    _down = down


def reset():
    set_outage(False)
