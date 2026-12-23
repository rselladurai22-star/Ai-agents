import your_code as m


def _from(answers):
    left = list(answers)
    return lambda: left.pop(0)


def test_shares():
    """Each answer gets its share"""
    got = m.ask_many(_from(["a", "b", "a", "a"]), 4)
    assert got == {"a": 0.75, "b": 0.25}, f"Got: {got!r}"


def test_order():
    """The most common answer comes first"""
    got = m.ask_many(_from(["a", "b", "b"]), 3)
    assert got and list(got) == ["b", "a"], f"Got: {got!r}"


def test_times():
    """It asks exactly as often as it is told to"""
    calls = []
    m.ask_many(lambda: calls.append(1) or "x", 7)
    assert len(calls) == 7, f"It asked {len(calls)} times."
