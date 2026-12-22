"""The hotel's booking system.

A pretend business system. Your code calls it; the model never can.
"""

_RECORDS = {
    501: {"booking_id": 501, "guest_id": "G-1", "room_type": "double", "check_in": "2027-05-02", "nights": 3, "passport_number": "X0000000"},
    502: {"booking_id": 502, "guest_id": "G-1", "room_type": "single", "check_in": "2027-05-02", "nights": 1, "passport_number": "X0000000"},
    610: {"booking_id": 610, "guest_id": "G-2", "room_type": "suite", "check_in": "2027-05-02", "nights": 2, "passport_number": "X0000000"},
}

_PRICES_PENCE = {"single": 8000, "double": 12000, "suite": 25000}

_down = False


class ServiceUnavailable(Exception):
    """The service did not answer."""


def find_booking(booking_id):
    """Return the booking as a dictionary, or None if there is no such booking.

    booking_id must be an integer, for example 501.
    Raises ServiceUnavailable when the service is down.
    """
    if _down:
        raise ServiceUnavailable("connect timeout to bookings-db-01.internal:5432")
    record = _RECORDS.get(booking_id)
    return dict(record) if record else None


def room_price_pence(room_type):
    """Return the nightly price in PENCE for "single", "double" or "suite". KeyError otherwise."""
    if _down:
        raise ServiceUnavailable("connect timeout to rates-db-01.internal:5432")
    return _PRICES_PENCE[room_type]


def set_outage(down):
    """Switch the simulated outage on or off."""
    global _down
    _down = down


def reset():
    set_outage(False)
