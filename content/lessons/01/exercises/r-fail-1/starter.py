import library


def loan_result(inputs, member_id):
    """Return (data, ok) for one loan."""
    ...


if __name__ == "__main__":
    print(loan_result({"loan_id": 301}, "M-4"))
    print(loan_result({"loan_id": 415}, "M-4"))     # belongs to M-6
    print(loan_result({"loan_id": "L301"}, "M-4"))
