"""The clinic's appointment system.

A pretend business system. Your code calls it; the model never can.
"""

_RECORDS = {
    "A-17": {"appointment_id": "A-17", "patient_id": "P-3", "status": "confirmed", "date": "2027-04-08", "time": "09:30", "doctor": "Dr Osei", "reason": "private medical note"},
    "A-21": {"appointment_id": "A-21", "patient_id": "P-3", "status": "cancelled", "date": "2027-04-12", "time": "14:00", "doctor": "Dr Lind", "reason": "private medical note"},
    "A-34": {"appointment_id": "A-34", "patient_id": "P-8", "status": "confirmed", "date": "2027-04-09", "time": "11:15", "doctor": "Dr Osei", "reason": "private medical note"},
}

_HOURS = {"weekday": "08:00-18:00", "saturday": "09:00-13:00", "sunday": "closed"}

_down = False


class ServiceUnavailable(Exception):
    """The service did not answer."""


def find_appointment(appointment_id):
    """Return the appointment as a dictionary, or None if there is no such appointment.

    appointment_id must be text in the form A-<number>, for example "A-17".
    Raises ServiceUnavailable when the service is down.
    """
    if _down:
        raise ServiceUnavailable("connect timeout to appointments-db-01.internal:5432")
    record = _RECORDS.get(appointment_id)
    return dict(record) if record else None


def opening_hours(day_type):
    """Return opening hours for "weekday", "saturday" or "sunday". KeyError otherwise."""
    if _down:
        raise ServiceUnavailable("connect timeout to clinic-db-01.internal:5432")
    return _HOURS[day_type]


def set_outage(down):
    """Switch the simulated outage on or off."""
    global _down
    _down = down


def reset():
    set_outage(False)
