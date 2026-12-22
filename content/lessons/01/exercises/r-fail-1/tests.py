import garage
import your_code as m


def test_found():
    """An owner sees the work and the date, and nothing else"""
    for raw in (2201, "2201"):
        got = m.repair_result({"job_id": raw}, "O-7")
        assert got == ({"work": "new brakes", "ready_on": "2027-05-06"}, True), f"Got: {got!r}"


def test_private():
    """Someone else's repair looks exactly like a missing one"""
    other, missing = m.repair_result({"job_id": 2230}, "O-7"), m.repair_result({"job_id": 999}, "O-7")
    assert other[1] is False and "gearbox" not in str(other), f"Got: {other!r}"
    assert other == missing, f"The difference gives it away: {other!r} and {missing!r}"


def test_bad_input():
    """Bad or missing numbers name the input"""
    for inputs in ({}, {"job_id": None}, {"job_id": "J2201"}, {"job_id": True}, {"job_id": -3}, {"job_id": 0}):
        data, ok = m.repair_result(inputs, "O-7")
        assert ok is False and "job_id" in data["error"], f"{inputs} gave {data!r}"


def test_outage():
    """An outage is reported without naming a server"""
    garage.set_outage(True)
    data, ok = m.repair_result({"job_id": 2201}, "O-7")
    assert ok is False and "unavailable" in data["error"].lower() and ".internal" not in data["error"], f"Got: {data!r}"
