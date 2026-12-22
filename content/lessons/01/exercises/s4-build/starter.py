import re


def parse_order_id(raw):
    """Turn what the model sent into a positive integer, or return None.

    Accept: 1042, "1042", " ORD-1042 ", "ord-1042"
    Reject: None, True, -5, 0, 10.5, "", "abc", "10 or 42", "ORD-"
    """
    ...


if __name__ == "__main__":
    for raw in (1042, " ORD-1042 ", "abc", None, True, "10 or 42"):
        print(repr(raw), "->", parse_order_id(raw))
