import library


def _parse(raw):
    if isinstance(raw, bool):
        return None
    if isinstance(raw, str) and raw.strip().isdecimal():
        raw = int(raw)
    return raw if isinstance(raw, int) and raw > 0 else None


def loan_result(inputs, member_id):
    """Return (data, ok) for one loan."""
    loan_id = _parse(inputs.get("loan_id"))
    if loan_id is None:
        return {"error": "loan_id must be a loan number, such as 301."}, False
    try:
        loan = library.find_loan(loan_id)
    except library.ServiceUnavailable:
        return {"error": "The library system is unavailable. Try again later."}, False
    if loan is None or loan["member_id"] != member_id:
        return {"error": "No loan was found with that number."}, False
    return {"title": loan["title"], "due_date": loan["due_date"]}, True


if __name__ == "__main__":
    print(loan_result({"loan_id": 301}, "M-4"))
    print(loan_result({"loan_id": 415}, "M-4"))     # belongs to M-6
    print(loan_result({"loan_id": "L301"}, "M-4"))
