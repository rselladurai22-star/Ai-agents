import your_code as m

CLAIM = "Great news! Your table for 4 is booked for 19:00."
LOOK = {"action": "free_seats", "input": {"hour": 19}, "result": 4}


def _book(result, hour=19):
    return {"action": "book", "input": {"hour": hour, "people": 4}, "result": result}


def _get(*history):
    got = m.summarise(list(history), CLAIM)
    assert isinstance(got, dict) and set(got) == {"booked", "message"}, f"Got: {got!r}"
    return got


def test_real():
    """A real booking is reported in the agent's words"""
    got = _get(LOOK, _book("booked"))
    assert got == {"booked": True, "message": CLAIM}, f"Got: {got}"


def test_failed():
    """A booking that failed isn't sold as a success"""
    got = _get(LOOK, _book("error: not enough seats"))
    assert got["booked"] is False and CLAIM not in got["message"] and len(got["message"]) > 10, f"Say honestly that there is no table. Got: {got}"


def test_fully_booked():
    """An error with the word "booked" in it is still an error"""
    got = _get(_book("error: fully booked"))
    assert got["booked"] is False, f"Got: {got}"


def test_never_tried():
    """An agent that never tried to book hasn't booked"""
    for history in ([], [LOOK]):
        got = _get(*history)
        assert got["booked"] is False and CLAIM not in got["message"], f"With the history {history}. Got: {got}"


def test_second_try():
    """A failure before the success doesn't matter"""
    got = _get(_book("error: not enough seats"), _book("booked", 20))
    assert got["booked"] is True, f"The second try worked. Got: {got}"


def test_failure_after():
    """A failure after the success doesn't undo it"""
    got = _get(_book("booked"), _book("error: not enough seats", 20))
    assert got["booked"] is True, f"The table at 19:00 is booked. Got: {got}"


def test_seats_only():
    """Free seats aren't a booking"""
    got = _get({"action": "free_seats", "input": {"hour": 19}, "result": "booked"})
    assert got["booked"] is False, f"free_seats answered 'booked', which means that others have taken the seats. Got: {got}"
