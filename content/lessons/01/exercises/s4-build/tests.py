import your_code as m


def _check(cases):
    for raw, expected in cases:
        got = m.parse_order_id(raw)
        assert got == expected and type(got) is type(expected), f"parse_order_id({raw!r}) gave {got!r}, expected {expected!r}."


def test_numbers():
    """Accepts a plain number, as an integer or as text"""
    _check([(1042, 1042), ("1042", 1042)])


def test_prefix():
    """Accepts the ORD- prefix in either case, with spaces around it"""
    _check([("ORD-1042", 1042), (" ORD-1042 ", 1042), ("ord-1042", 1042)])


def test_bad_text():
    """Rejects text that is not exactly one order number"""
    _check([("", None), ("abc", None), ("10 or 42", None), ("ORD-", None), ("1042; DROP TABLE", None)])


def test_bad_types():
    """Rejects missing, true/false, negative, zero and decimal values"""
    _check([(None, None), (True, None), (-5, None), (0, None), (10.5, None), ([1042], None)])
