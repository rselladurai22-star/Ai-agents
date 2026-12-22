import garage


def repair_result(inputs, owner_id):
    """Return (data, ok) for one repair job."""
    ...


if __name__ == "__main__":
    print(repair_result({"job_id": 2201}, "O-7"))
    print(repair_result({"job_id": 2230}, "O-7"))     # belongs to O-9
    print(repair_result({"job_id": "J2201"}, "O-7"))
