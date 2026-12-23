import your_code as m

WAYS = {"rules": {"right": 0.8, "price": 0, "fixed": 2}, "model": {"right": 0.9, "price": 0.1, "fixed": 5}, "person": {"right": 0.98, "price": 0.6, "fixed": 0}}


def _is(expected, *args, **more):
    got = m.cheapest(WAYS, *args, **more)
    assert got == expected, f"For {args} {more} expected {expected!r}. Got: {got!r}"


def test_as_before():
    """Without a minimum, the cheapest wins"""
    _is("rules", 100, 0.5)
    _is("person", 100, 10)
    _is("person", 1, 0.5)


def test_minimum():
    """An approach that is wrong too often isn't considered, however cheap it is"""
    _is("model", 100, 0.5, at_least=0.85)
    _is("person", 100, 0.5, at_least=0.95)


def test_exact():
    """Exactly the minimum is enough"""
    _is("model", 100, 0.5, at_least=0.9)


def test_none():
    """If nothing is good enough, the result is None"""
    _is(None, 100, 0.5, at_least=0.99)
