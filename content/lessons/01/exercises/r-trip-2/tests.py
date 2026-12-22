import your_code as m


def _ask(*ids):
    return {"role": "assistant", "content": [{"type": "text", "text": "One moment."}] + [
        {"type": "tool_use", "id": i, "name": "find_table", "input": {}} for i in ids]}


def _reply(*ids):
    return {"role": "user", "content": [{"type": "tool_result", "tool_use_id": i, "content": "ok"} for i in ids]}


Q = {"role": "user", "content": "Any tables?"}
A = {"role": "assistant", "content": "Yes."}


def _check(messages, expected):
    got = m.first_break(messages)
    assert got == expected and type(got) is type(expected), f"Got {got!r}, expected {expected!r}."


def test_sound():
    """A sound conversation gives None"""
    _check([Q, _ask("a", "b"), _reply("b", "a"), A], None)
    _check([Q, A], None)


def test_no_result():
    """A question typed instead of a result is found"""
    _check([Q, _ask("a"), Q], 1)


def test_partial():
    """Two requests with one result is found"""
    _check([Q, _ask("a", "b"), _reply("a"), A], 1)


def test_end():
    """A request at the very end is found"""
    _check([Q, _ask("a"), _reply("a"), A, Q, _ask("b")], 5)


def test_late():
    """A result that comes too late does not count"""
    _check([Q, _ask("a"), Q, _reply("a")], 1)
