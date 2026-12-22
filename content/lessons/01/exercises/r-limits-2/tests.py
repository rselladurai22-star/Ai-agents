import copy

import your_code as m

ROWS = [{"question": "Hi", "reply": "Hello!"}, {"question": "Broken", "reply": None}, {"question": "Thanks", "reply": "Welcome."}]


def test_empty():
    """A new chat has only the question"""
    assert m.build_messages([], "Hi") == [{"role": "user", "content": "Hi"}]


def test_order():
    """Earlier turns come first, in order, with the right roles"""
    got = m.build_messages([ROWS[0], ROWS[2]], "Bye")
    assert [(x["role"], x["content"]) for x in got] == [
        ("user", "Hi"), ("assistant", "Hello!"), ("user", "Thanks"), ("assistant", "Welcome."), ("user", "Bye")], f"Got: {got}"


def test_failed_turn():
    """A turn that failed halfway is left out completely"""
    got = m.build_messages(ROWS, "Bye")
    assert "Broken" not in str(got) and len(got) == 5, f"Got: {got}"


def test_unchanged():
    """The stored rows are not changed"""
    rows = copy.deepcopy(ROWS)
    m.build_messages(rows, "Bye")
    assert rows == ROWS
