import your_code as m


def _raises(exc):
    def tool(*args, **kwargs):
        raise exc
    return tool


def test_works():
    """A result is returned with True, for any kind of arguments"""
    safe = m.guard(lambda a, b=0: a + b, [])
    assert safe(1, b=2) == (3, True) and safe(5) == (5, True)


def test_empty_result():
    """An empty result is still a success"""
    assert m.guard(lambda: [], [])() == ([], True)


def test_expected():
    """A LookupError's message is passed on, and not logged"""
    log = []
    assert m.guard(_raises(LookupError("Only 3 floors.")), log)() == ({"error": "Only 3 floors."}, False)
    assert log == []


def test_unexpected():
    """Any other error is hidden and logged"""
    log = []
    data, ok = m.guard(_raises(RuntimeError("db-7 refused")), log)()
    assert (data, ok) == ({"error": "This is unavailable right now."}, False), f"Got: {data!r}"
    assert len(log) == 1 and "db-7 refused" in log[0], f"The log holds {log!r}"


def test_key_error():
    """KeyError and IndexError are bugs, not messages for the user"""
    for exc in (KeyError("cust_ref"), IndexError("list index out of range")):
        log = []
        data, _ = m.guard(_raises(exc), log)()
        assert data == {"error": "This is unavailable right now."} and log, f"{exc!r} gave {data!r}"
