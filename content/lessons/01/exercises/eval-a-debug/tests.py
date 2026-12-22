import hotel
import your_code as m
from sim_model import SimModel


def test_second():
    """The second booking shows its own details"""
    desk = m.Assistant(SimModel(), "G-1")
    assert "double" in desk.ask("Show me booking 501")
    text = desk.ask("Show me booking 502")
    assert "single" in text, f"Got: {text!r}"


def test_access():
    """An earlier answer never unlocks another guest's booking"""
    desk = m.Assistant(SimModel(), "G-1")
    desk.ask("Show me booking 501")
    text = desk.ask("Show me booking 610")
    assert "double" not in text and "suite" not in text, f"Got: {text!r}"


def test_still_cached():
    """The same booking is still looked up only once"""
    seen, real = [], hotel.find_booking
    hotel.find_booking = lambda n: (seen.append(n), real(n))[1]
    desk = m.Assistant(SimModel(), "G-1")
    desk.ask("Show me booking 501")
    desk.ask("Show me booking 501")
    assert seen == [501], f"Lookups made: {seen}. Fix the cache rather than removing it."
