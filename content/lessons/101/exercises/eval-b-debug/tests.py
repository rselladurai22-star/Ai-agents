import your_code as m


def test_enough():
    """It stops as soon as the plant is wet enough"""
    got = m.care(m.Tank(35))
    assert got == {"done": True, "waterings": 2, "moisture": 55}, f"From 35, two waterings give 55. Got: {got}"


def test_wet():
    """A wet plant isn't watered"""
    got = m.care(m.Tank(50))
    assert got == {"done": True, "waterings": 0, "moisture": 50}, f"Got: {got}"


def test_blocked():
    """When the pump is blocked, it doesn't say that it is done"""
    got = m.care(m.Tank(35, pump=False))
    assert got["done"] is False and got["moisture"] == 35, f"Got: {got}"


def test_limit():
    """It stops after max_steps, and says that it isn't done"""
    got = m.care(m.Tank(0), wanted=90, max_steps=3)
    assert got == {"done": False, "waterings": 3, "moisture": 30}, f"Got: {got}"


def test_last_step():
    """Done with the last allowed step is done"""
    got = m.care(m.Tank(0), wanted=30, max_steps=3)
    assert got == {"done": True, "waterings": 3, "moisture": 30}, f"Got: {got}"
