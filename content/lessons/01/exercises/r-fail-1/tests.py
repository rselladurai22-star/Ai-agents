import library
import your_code as m


def test_found():
    """A member sees the title and due date, and nothing else"""
    for raw in (301, "301"):
        got = m.loan_result({"loan_id": raw}, "M-4")
        assert got == ({"title": "Dune", "due_date": "2027-02-11"}, True), f"Got: {got!r}"


def test_private():
    """Someone else's loan looks exactly like a missing one"""
    other, missing = m.loan_result({"loan_id": 415}, "M-4"), m.loan_result({"loan_id": 999}, "M-4")
    assert other[1] is False and "Kim" not in str(other), f"Got: {other!r}"
    assert other == missing, f"The difference gives it away: {other!r} and {missing!r}"


def test_bad_input():
    """Bad or missing numbers name the input"""
    for inputs in ({}, {"loan_id": None}, {"loan_id": "L301"}, {"loan_id": True}, {"loan_id": -3}, {"loan_id": 0}):
        data, ok = m.loan_result(inputs, "M-4")
        assert ok is False and "loan_id" in data["error"], f"{inputs} gave {data!r}"


def test_outage():
    """An outage is reported without naming a server"""
    library.set_outage(True)
    data, ok = m.loan_result({"loan_id": 301}, "M-4")
    assert ok is False and "unavailable" in data["error"].lower() and "internal" not in data["error"], f"Got: {data!r}"
