import your_code as m

M = 1_000_000


def _is(got, expected, why):
    assert isinstance(got, (int, float)) and abs(got - expected) < 1e-6, f"{why} Expected {expected}. Got: {got!r}"


def test_one():
    """One turn: the question and the reply"""
    _is(m.chat_cost([(M, M)], 2, 10), 12, "A million tokens each way, at 2 and 10.")


def test_two():
    """The second request sends the first turn again"""
    _is(m.chat_cost([(100, 200), (50, 100)], M, 0), 450, "At 1 for each input token: 100, then 100 + 200 + 50.")


def test_replies():
    """Each reply is paid for once as output"""
    _is(m.chat_cost([(100, 200), (50, 100)], 0, M), 300, "At 1 for each output token: 200 + 100.")


def test_empty():
    """No turns cost nothing"""
    _is(m.chat_cost([], 2, 10), 0, "Nothing was sent.")
