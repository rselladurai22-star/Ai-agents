import copy

import your_code as m


class Spy:
    """Stands in for the model, and keeps a copy of what it was sent."""

    def __init__(self):
        self.sent = []
        self.broken = False

    def __call__(self, messages):
        self.sent.append(copy.deepcopy(messages))
        if self.broken:
            raise ConnectionError("The model is not available.")
        return f"reply {len(self.sent)}"


def _pairs(messages):
    return [(x["role"], x["content"]) for x in messages]


def test_first():
    """The first request holds the instructions and the question"""
    spy = Spy()
    got = m.Chat(spy, "Be brief.").say("Hello")
    assert got == "reply 1", f"say returned {got!r}."
    assert _pairs(spy.sent[0]) == [("system", "Be brief."), ("user", "Hello")], f"Sent: {_pairs(spy.sent[0])}"


def test_second():
    """The second request holds the whole conversation"""
    spy = Spy()
    chat = m.Chat(spy, "Be brief.")
    chat.say("Hello")
    chat.say("Bye")
    assert len(spy.sent) == 2, f"Expected 2 requests to the model, saw {len(spy.sent)}."
    assert _pairs(spy.sent[1]) == [("system", "Be brief."), ("user", "Hello"), ("assistant", "reply 1"), ("user", "Bye")], f"Sent: {_pairs(spy.sent[1])}"


def test_separate():
    """Two chats don't share anything"""
    spy = Spy()
    first, second = m.Chat(spy, "A"), m.Chat(spy, "B")
    first.say("My name is Ada.")
    second.say("Hello")
    assert len(spy.sent) == 2, f"Expected 2 requests to the model, saw {len(spy.sent)}."
    assert "Ada" not in str(spy.sent[1]), "The second customer's request holds the first customer's name."


def test_failure():
    """A question that failed is not kept"""
    spy = Spy()
    chat = m.Chat(spy, "A")
    spy.broken = True
    try:
        chat.say("Hello")
    except ConnectionError:
        pass
    else:
        assert False, "Let the error through, so that the caller knows."
    spy.broken = False
    chat.say("Hello")
    assert _pairs(spy.sent[1]) == [("system", "A"), ("user", "Hello")], f"The failed question is still there: {_pairs(spy.sent[1])}"
