import your_code as m
from sim_model import SimModel

FACTS = {1001: "processing", 1042: "shipped", 1055: "cancelled", 1077: "delivered"}


def _check(*numbers):
    answer = m.ask(SimModel(), "Where are orders " + " and ".join(map(str, numbers)) + "?")
    for n in numbers:
        part = answer.split(f"order {n}. ")[1].split("Here is")[0]
        assert FACTS[n] in part, f"Order {n} is {FACTS[n]}, but the customer was told: {part.strip()!r}"


def test_ascending():
    """Correct when the numbers are in ascending order"""
    _check(1001, 1042)


def test_descending():
    """Correct when the numbers are in descending order"""
    _check(1042, 1001)


def test_three():
    """Correct for three orders in mixed order"""
    _check(1055, 1001, 1077)
