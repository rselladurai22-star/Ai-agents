import your_code as m


def _same(text):
    numbers = m.encode(text)
    got = m.decode(numbers)
    assert got == text, f"{text!r} came back as {got!r}, from the numbers {numbers}."


def test_codes():
    """Two different order codes get different numbers"""
    assert m.encode("ORD-77") != m.encode("ORD-78"), "Both codes became the same numbers, so the model can't tell them apart."


def test_round_trip():
    """Text that is encoded and decoded comes back unchanged"""
    for text in ("where is order ORD-77", "  two  spaces ", "Is it 5?", ""):
        _same(text)


def test_any_letter():
    """Names and signs from any language survive"""
    for text in ("where is Zoë", "日本", "thanks 🙂"):
        _same(text)


def test_pieces():
    """Known pieces still take one number each"""
    got = m.encode("where is my order")
    assert got == [257, 256, 258, 256, 259, 256, 260], f"Got: {got}"


def test_longest():
    """The longest known piece wins"""
    got = m.encode("parcels")
    assert got == [262], f"'parcels' is a known piece, so it needs one number. Got: {got}"
