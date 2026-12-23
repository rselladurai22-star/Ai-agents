import your_code as m


def test_fire():
    """At 72 degrees, people are told to leave"""
    got = m.advise({"temperature": 72})
    assert got == "leave the building", f"Got: {got!r}"


def test_middle():
    """At 47 degrees, the technician is called"""
    got = m.advise({"temperature": 47})
    assert got == "call the technician", f"Got: {got!r}"


def test_border():
    """Exactly at a limit, its rule applies"""
    got = [m.advise({"temperature": t}) for t in (29.9, 30, 45, 60)]
    assert got == ["all fine", "open the windows", "call the technician", "leave the building"], f"For 29.9, 30, 45 and 60 degrees. Got: {got}"


def test_any_order():
    """The order in the list doesn't matter"""
    got = m.advise({"temperature": 50}, [(60, "c"), (30, "a"), (45, "b")]), m.advise({"temperature": 50}, [(45, "b"), (30, "a"), (60, "c")])
    assert got == ("b", "b"), f"At 50 degrees the rule for 45 is the most serious one that applies. Got: {got}"


def test_missing():
    """Without a reading, it doesn't say that all is fine"""
    for reading in ({"temperature": None}, {}):
        got = m.advise(reading)
        assert isinstance(got, str) and got != "all fine" and got not in [a for _, a in m.RULES], f"For {reading} nobody knows how hot it is. Say that. Got: {got!r}"


def test_zero():
    """0 degrees is a reading"""
    got = m.advise({"temperature": 0})
    assert got == "all fine", f"Got: {got!r}"
