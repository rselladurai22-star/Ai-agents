"""The library's loan system.

A pretend business system. Your code calls it; the model never can.
"""

_RECORDS = {
    301: {"loan_id": 301, "member_id": "M-4", "title": "Dune", "due_date": "2027-02-11", "home_address": "9 Station Road"},
    302: {"loan_id": 302, "member_id": "M-4", "title": "Emma", "due_date": "2027-02-18", "home_address": "9 Station Road"},
    415: {"loan_id": 415, "member_id": "M-6", "title": "Kim", "due_date": "2027-02-09", "home_address": "9 Station Road"},
}

_FINES_PENCE = {"book": 20, "film": 50, "magazine": 10}

_down = False


class ServiceUnavailable(Exception):
    """The service did not answer."""


def find_loan(loan_id):
    """Return the loan as a dictionary, or None if there is no such loan.

    loan_id must be an integer, for example 301.
    Raises ServiceUnavailable when the service is down.
    """
    if _down:
        raise ServiceUnavailable("connect timeout to loans-db-01.internal:5432")
    record = _RECORDS.get(loan_id)
    return dict(record) if record else None


def daily_fine_pence(item_type):
    """Return the fine per day in PENCE for "book", "film" or "magazine". KeyError otherwise."""
    if _down:
        raise ServiceUnavailable("connect timeout to fines-db-01.internal:5432")
    return _FINES_PENCE[item_type]


def set_outage(down):
    """Switch the simulated outage on or off."""
    global _down
    _down = down


def reset():
    set_outage(False)
