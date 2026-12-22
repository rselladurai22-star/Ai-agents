import your_code as m


def _check(answer, facts, expected):
    got = m.unsupported_numbers(answer, facts)
    assert got == expected, f"For {answer!r} with facts {facts!r}: got {got!r}, expected {expected!r}."


def test_supported():
    """Numbers found in the facts are fine"""
    _check("It costs 80 for 2 nights.", "2 nights, 80 euros", [])


def test_invented():
    """Invented numbers are returned in order"""
    _check("Pay 95 by 14 May.", "80 euros", ["95", "14"])


def test_commas():
    """1,250 and 1250 are the same number"""
    _check("That is 1,250 in total.", "Total 1250", [])
    _check("That is 1250 in total.", "Total 1,250", [])


def test_decimals():
    """12.50 is one number"""
    _check("It is 12.50 each.", "12 items, 50 left", ["12.50"])


def test_whole_numbers():
    """5 is not supported by 15"""
    _check("You have 5 days.", "15 days", ["5"])


def test_repeats():
    """A repeated number is returned once"""
    _check("7, yes, 7.", "none", ["7"])
