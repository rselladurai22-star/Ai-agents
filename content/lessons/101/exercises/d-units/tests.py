import your_code as m


def test_kilograms():
    """A parcel of 12 kilograms goes on the large belt"""
    got = m.belt({"value": 12, "unit": "kg"})
    assert got == "large", f"Got: {got!r}"


def test_same_weight():
    """900 g and 0.9 kg are the same weight"""
    got = m.belt({"value": 900, "unit": "g"}), m.belt({"value": 0.9, "unit": "kg"})
    assert got == ("large", "large"), f"Got: {got}"


def test_small():
    """Light things stay on the small belt, in both units"""
    got = m.belt({"value": 20, "unit": "g"}), m.belt({"value": 0.02, "unit": "kg"})
    assert got == ("small", "small"), f"Got: {got}"


def test_border():
    """Exactly on the line is large"""
    got = m.belt({"value": 500, "unit": "g"}), m.belt({"value": 0.5, "unit": "kg"}), m.belt({"value": 499, "unit": "g"})
    assert got == ("large", "large", "small"), f"For 500 g, 0.5 kg and 499 g. Got: {got}"


def test_unknown():
    """A unit it doesn't know, or none at all, is an error and not a guess"""
    for reading in ({"value": 700, "unit": "lb"}, {"value": 700}):
        try:
            got = m.belt(reading)
        except ValueError as problem:
            assert len(str(problem)) > 3, "Say in the error which unit is the problem."
        except Exception as problem:
            raise AssertionError(f"For {reading}, raise a ValueError with a clear text. It raised {type(problem).__name__}.")
        else:
            raise AssertionError(f"For {reading}, raise a ValueError. It answered {got!r}.")
