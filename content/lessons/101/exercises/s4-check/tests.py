import your_code as m

FACTS = {"name": "Alba tent", "people": 2, "weight in kg": 1.9, "price in euros": 189}


def _list(text, facts=FACTS):
    got = m.unsupported(text, facts)
    assert isinstance(got, list), f"Return a list. Got: {got!r}"
    return got


def test_invented():
    """It finds the numbers that nobody gave the model"""
    got = _list("Sleeps 2, stands in 5 minutes, 10 year guarantee.")
    assert got == [5, 10], f"Got: {got}"


def test_clean():
    """A text with only true numbers gives an empty list"""
    got = _list("For 2 people. It weighs 1.9 kg and costs 189 euros.")
    assert got == [], f"Got: {got}"


def test_decimal():
    """1.9 is one number, and a full stop after a number isn't part of it"""
    got = _list("It weighs 1.8. It costs 189.")
    assert got == [1.8], f"Got: {got}"


def test_same_value():
    """189.0 and 189 are the same number"""
    got = _list("Only 189.0 euros, for 2.0 people")
    assert got == [], f"Got: {got}"


def test_part():
    """A number inside another number isn't enough"""
    got = _list("Now 18 euros!")
    assert got == [18], f"18 is only a part of 189. Got: {got}"


def test_once():
    """Each number is listed once, in the order of the text"""
    got = _list("In 7 or 3 days. Yes, in 7 days!")
    assert got == [7, 3], f"Got: {got}"


def test_names():
    """Facts that are texts don't disturb it, and don't count"""
    got = _list("Room 12", {"room": "blue", "floor": 12})
    assert got == [], f"Got: {got}"
    got = _list("Holds 300 litres and has 40 pockets.", {"name": "Trail 300", "straps (40 cm)": 2})
    assert got == [300, 40], f"Neither a name with a 300 in it nor the name of a fact says how much it holds. Got: {got}"
