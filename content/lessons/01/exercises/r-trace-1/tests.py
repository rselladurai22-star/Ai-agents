import your_code as m


def _trace(number=7731, ok=True, status="waiting", text="It is waiting.", result=True):
    steps = [{"step": "question", "text": "Booking 7731?"},
             {"step": "tool_call", "id": "x", "name": "get_booking", "input": {"id": 1000}},
             {"step": "tool_call", "id": "a", "name": "get_booking", "input": {"id": number}},
             {"step": "tool_result", "id": "x", "ok": True, "content": {"status": "cancelled"}}]
    if result:
        steps.append({"step": "tool_result", "id": "a", "ok": ok, "content": {"status": status} if ok else {"error": "down"}})
    return steps + [{"step": "answer", "text": text}]


def _check(trace, expected):
    got = m.first_fault(trace, 7731, "waiting")
    assert got == expected, f"Got {got!r}, expected {expected!r} for {trace}"


def test_fine():
    """A correct trace has no fault, even with another call in it"""
    _check(_trace(), None)
    assert m.first_fault(_trace(status="late", text="late"), 7731, "waiting") is not None


def test_no_call():
    """No call at all is a tool_call fault"""
    _check([{"step": "question", "text": "?"}, {"step": "answer", "text": "It is waiting."}], "tool_call")


def test_wrong_number():
    """A call for another number is a tool_call fault"""
    _check(_trace(number=7713), "tool_call")


def test_result():
    """A failed, wrong or missing result is a tool_result fault"""
    _check(_trace(ok=False), "tool_result")
    _check(_trace(status="confirmed"), "tool_result")
    _check(_trace(result=False), "tool_result")


def test_answer():
    """A misread result is an answer fault"""
    _check(_trace(text="It is confirmed."), "answer")
