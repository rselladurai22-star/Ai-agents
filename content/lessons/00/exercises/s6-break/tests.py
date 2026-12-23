import your_code as m

RULE = "Always answer in French."


def words(text):
    return len(text.split())


def _chat(*texts):
    return [{"role": "user" if i % 2 == 0 else "assistant", "content": t} for i, t in enumerate(texts)]


def _said(got):
    return [x["content"] for x in got]


def test_rule():
    """The instructions are there, however long the chat is"""
    got = m.prepare(RULE, _chat(*["some words here"] * 21), 12, words)
    assert got and got[0] == {"role": "system", "content": RULE}, f"The first message is {got[0] if got else None}."


def test_fits():
    """Everything together stays within the limit"""
    got = m.prepare(RULE, _chat(*["some words here"] * 21), 12, words)
    total = sum(words(t) for t in _said(got))
    assert total <= 12, f"The limit is 12, and this needs {total}. The instructions take room too."


def test_newest():
    """The newest messages are the ones that stay"""
    chat = _chat("one", "two", "three", "four", "five")
    got = m.prepare(RULE, chat, 7, words)
    assert _said(got) == [RULE, "three", "four", "five"], f"The rule needs 4, so there is room for 3 more. Got: {_said(got)}"
    assert len(chat) == 5, f"The caller's own chat had 5 messages and now has {len(chat)}. Work on a copy."


def test_starts_with_user():
    """After trimming, the chat doesn't begin with an answer to nothing"""
    got = m.prepare(RULE, _chat("one", "two", "three", "four", "five"), 6, words)
    assert _said(got) == [RULE, "five"], f"'four' fits, but it answers a question that is gone. Got: {_said(got)}"


def test_short():
    """A short chat is sent whole"""
    chat = _chat("one", "two", "three")
    got = m.prepare(RULE, chat, 50, words)
    assert _said(got) == [RULE, "one", "two", "three"] and len(chat) == 3, f"Got: {_said(got)}"


def test_too_long():
    """If the newest message can't fit, it says so with a ValueError"""
    try:
        got = m.prepare(RULE, _chat("one two three four five"), 6, words)
    except ValueError:
        return
    assert False, f"The question is missing, and nobody was told. Got: {_said(got)}"


def test_no_room():
    """If even the instructions don't fit, it says so with a ValueError"""
    try:
        got = m.prepare(RULE, _chat("one"), 3, words)
    except ValueError:
        return
    except IndexError:
        assert False, "Your loop goes on when no message is left. Stop it when the list is empty."
    assert False, f"The rule needs 4 and the limit is 3. Got: {_said(got)}"
