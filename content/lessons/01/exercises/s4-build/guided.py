import re


def parse_order_id(raw):
    """Turn what the model sent into a positive integer, or return None."""
    if ___:                         # True is an int in Python
        return None
    if isinstance(raw, int):
        return ___   # only if it is positive
    if isinstance(raw, str):
        # At most 12 digits: converting thousands of them raises an error.
        match = re.fullmatch(___, raw.strip(), re.IGNORECASE)
        if match and int(match[1]) > 0:
            return int(match[1])
    return None


if __name__ == "__main__":
    for raw in (1042, " ORD-1042 ", "abc", None, True, "10 or 42"):
        print(repr(raw), "->", parse_order_id(raw))
