import your_code as m
from bistro import GOAL, Bistro, decide


def _run(free, **more):
    place = Bistro(free)
    got = m.run_agent(decide, place.tools(), GOAL, **more)
    assert isinstance(got, dict) and set(got) == {"done", "answer", "history"}, f"Return done, answer and history. Got: {got!r}"
    return got, place


def test_books():
    """It looks for seats, books, and says so"""
    got, place = _run({19: 6})
    assert place.booked == [(19, 4)] and got["done"] is True and "19:00" in str(got["answer"]), f"Booked: {place.booked}. Got: {got}"


def test_history():
    """Each step is written down with its input and its result"""
    got, _ = _run({19: 6})
    assert got["history"] == [{"action": "free_seats", "input": {"hour": 19}, "result": 6}, {"action": "book", "input": {"hour": 19, "people": 4}, "result": "booked"}], f"Got: {got['history']}"


def test_adapts():
    """When the first times are full, it goes on to the next"""
    got, place = _run({19: 2, 20: 0, 21: 8})
    assert place.booked == [(21, 4)] and len(got["history"]) == 4, f"It needs three looks and one booking. Booked: {place.booked}, steps: {len(got['history'])}"


def test_nothing():
    """When everything is full, it books nothing and says so"""
    got, place = _run({})
    assert place.booked == [] and got["done"] is True and "no table" in got["answer"], f"Got: {got}"


def test_limit():
    """It stops after max_steps, done or not"""
    calls = []
    def never_ends(goal, history):
        calls.append(len(history))
        assert len(calls) < 50, "It never stops. Count the steps."
        return {"action": "look", "input": {}}
    got = m.run_agent(never_ends, {"look": lambda: "nothing"}, {}, max_steps=3)
    assert got["done"] is False and got["answer"] is None and len(got["history"]) == 3, f"Expected three steps and then an end that says so. Got: {got}"


def test_unknown():
    """A tool that doesn't exist gives a result that says so, and the work goes on"""
    def asks(goal, history):
        return {"action": "finish", "answer": "ok"} if history else {"action": "fly", "input": {"to": "Rome"}}
    got = m.run_agent(asks, {}, {})
    assert got["done"] is True and "fly" in str(got["history"][0]["result"]), f"Write a result that names the missing tool. Got: {got}"
