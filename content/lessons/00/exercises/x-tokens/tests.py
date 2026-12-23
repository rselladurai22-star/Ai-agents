import your_code as m


def test_languages():
    """Every language gets its own number"""
    got = m.compare({"English": "hello", "Greek": "γεια"}, lambda t: list(t.encode()))
    assert got == {"English": 1.0, "Greek": 0.5}, f"Each Greek letter needs two bytes, so 4 characters take 8 tokens: 0.5. Got: {got!r}"


def test_order():
    """The language with the most characters for each token comes first"""
    got = m.compare({"a": "xx", "b": "xxxx", "c": "xxx"}, lambda t: [1])
    assert list(got) == ["b", "c", "a"], f"Got: {got!r}"


def test_rounded():
    """The numbers have two decimals"""
    got = m.compare({"a": "xxxx"}, lambda t: [1, 2, 3])
    assert got == {"a": 1.33}, f"Got: {got!r}"


def test_empty():
    """An empty text is left out"""
    assert m.compare({"a": "", "b": "x"}, lambda t: list(t)) == {"b": 1.0}
