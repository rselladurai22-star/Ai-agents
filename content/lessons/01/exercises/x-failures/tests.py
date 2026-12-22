import your_code as m


def _check(expected, *values):
    for raw in values:
        got = m.parse_order_id(raw)
        assert got == expected and type(got) is type(expected), f"{raw!r} gave {got!r}, expected {expected!r}."


def test_hash():
    """Accepts #1042"""
    _check(1042, "#1042", " #1042 ")


def test_word():
    """Accepts order 1042, in capitals or not"""
    _check(1042, "order 1042", "Order 1042", "ORDER 1042")


def test_before():
    """Still accepts everything it accepted before"""
    _check(1042, 1042, "1042", "ORD-1042", " ord-1042 ")


def test_refused():
    """Still refuses anything it would have to guess"""
    _check(None, "10 or 42", "order", "#", "#-5", "order 10 or 42", "border 1042", "", None, True, -3, 0, "order 0")
