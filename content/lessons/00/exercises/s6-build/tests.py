import your_code as m


def _chat(*texts):
    return [{"role": "user" if i % 2 == 0 else "assistant", "content": t} for i, t in enumerate(texts)]


def words(text):
    return len(text.split())


def test_script():
    """The chat becomes one text that ends where the assistant should speak"""
    got = m.to_script(_chat("Hi", "Hello!", "Bye"))
    assert got == "user: Hi\nassistant: Hello!\nuser: Bye\nassistant:", f"Got: {got!r}"


def test_all():
    """If everything fits, nothing is left out"""
    chat = _chat("one two", "three", "four")
    got = m.newest_that_fit(chat, 4, words)
    assert got == chat, f"The contents need exactly 4 tokens. Got: {got}"


def test_newest():
    """The oldest messages go first, and the order stays the same"""
    chat = _chat("one two", "three", "four five")
    got = m.newest_that_fit(chat, 3, words)
    assert got == chat[1:], f"Got: {got}"


def test_no_gaps():
    """After a message that doesn't fit, older ones are not added"""
    chat = _chat("one", "a very long reply here", "two")
    got = m.newest_that_fit(chat, 3, words)
    assert got == chat[2:], f"'one' would fit, but the reply to it is missing, so the chat would make no sense. Got: {got}"


def test_unchanged():
    """The original chat is not changed"""
    chat = _chat("one two", "three")
    m.newest_that_fit(chat, 1, words)
    assert len(chat) == 2, "Build a new list."
