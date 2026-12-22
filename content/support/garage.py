"""The garage's repair system.

A pretend business system. Your code calls it; the model never can.
"""

_RECORDS = {
    2201: {"job_id": 2201, "owner_id": "O-7", "work": "new brakes", "ready_on": "2027-05-06", "phone": "555 0142"},
    2202: {"job_id": 2202, "owner_id": "O-7", "work": "tyre change", "ready_on": "2027-05-19", "phone": "555 0142"},
    2230: {"job_id": 2230, "owner_id": "O-9", "work": "gearbox", "ready_on": "2027-05-11", "phone": "555 0177"},
}

_down = False


class ServiceUnavailable(Exception):
    """The service did not answer."""


def find_job(job_id):
    """Return the repair job as a dictionary, or None if there is no such job.

    job_id must be an integer, for example 2201.
    Raises ServiceUnavailable when the service is down.
    """
    if _down:
        raise ServiceUnavailable("connect timeout to repairs-db-01.internal:5432")
    record = _RECORDS.get(job_id)
    return dict(record) if record else None


def set_outage(down):
    """Switch the simulated outage on or off."""
    global _down
    _down = down


def reset():
    set_outage(False)
