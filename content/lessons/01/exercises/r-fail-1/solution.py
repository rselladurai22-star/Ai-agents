import re

import garage


def _parse(raw):
    if isinstance(raw, bool):
        return None
    if isinstance(raw, str) and re.fullmatch(r"[0-9]{1,12}", raw.strip()):
        raw = int(raw)
    return raw if isinstance(raw, int) and raw > 0 else None


def repair_result(inputs, owner_id):
    """Return (data, ok) for one repair job."""
    job_id = _parse(inputs.get("job_id"))
    if job_id is None:
        return {"error": "job_id must be a job number, such as 2201."}, False
    try:
        job = garage.find_job(job_id)
    except garage.ServiceUnavailable:
        return {"error": "The repair system is unavailable. Try again later."}, False
    if job is None or job["owner_id"] != owner_id:
        return {"error": "No repair job was found with that number."}, False
    return {"work": job["work"], "ready_on": job["ready_on"]}, True


if __name__ == "__main__":
    print(repair_result({"job_id": 2201}, "O-7"))
    print(repair_result({"job_id": 2230}, "O-7"))     # belongs to O-9
    print(repair_result({"job_id": "J2201"}, "O-7"))
