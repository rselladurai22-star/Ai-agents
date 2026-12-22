import your_code as m

SCHEMA = {"properties": {"amount": {"type": "integer"}, "currency": {"type": "string", "enum": ["GBP", "EUR"]},
                         "urgent": {"type": "boolean"}}, "required": ["amount", "currency"]}


def _check(inputs, expected):
    got = m.check_inputs(SCHEMA, inputs)
    assert got == expected, f"For {inputs}: got {got!r}, expected {expected!r}."


def test_valid():
    """Valid inputs give no messages"""
    _check({"amount": 12, "currency": "GBP"}, [])
    _check({"amount": 12, "currency": "EUR", "urgent": False}, [])


def test_missing():
    """Missing required inputs are named"""
    _check({}, ["amount is required", "currency is required"])


def test_unknown():
    """Extra inputs are named"""
    _check({"amount": 1, "currency": "GBP", "note": "x"}, ["note is not a known input"])


def test_type():
    """Wrong types are named"""
    _check({"amount": "12", "currency": "GBP"}, ["amount must be integer"])
    _check({"amount": 1, "currency": "GBP", "urgent": 1}, ["urgent must be boolean"])


def test_bool():
    """True is not accepted as an integer"""
    _check({"amount": True, "currency": "GBP"}, ["amount must be integer"])


def test_enum():
    """A value outside the choices lists the choices"""
    _check({"amount": 1, "currency": "USD"}, ["currency must be one of: GBP, EUR"])


def test_order():
    """Missing inputs come first, then the others in order"""
    _check({"note": 1, "currency": 5}, ["amount is required", "note is not a known input", "currency must be string"])
