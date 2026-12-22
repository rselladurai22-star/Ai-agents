def guard(function, log):
    """Return a version of function that never raises and returns (data, ok)."""
    def safe(*args, **kwargs):
        try:
            return function(*args, **kwargs), True
        except Exception as exc:
            if isinstance(exc, LookupError) and not isinstance(exc, (KeyError, IndexError)):
                return {"error": str(exc)}, False
            log.append(str(exc))
            return {"error": "This is unavailable right now."}, False
    return safe


if __name__ == "__main__":
    def find_desk(floor):
        if floor > 3:
            raise LookupError("There are only 3 floors.")
        return {"desk": f"{floor}-12"}

    safe = guard(find_desk, [])
    if safe:
        print(safe(2), safe(floor=9))
