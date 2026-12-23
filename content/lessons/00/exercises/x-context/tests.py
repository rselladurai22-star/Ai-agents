import your_code as m


def words(text):
    return len(text.split())


CHAT = [{"role": "user", "content": "one two three"}, {"role": "assistant", "content": "four"}, {"role": "user", "content": "five six"}]


def test_note():
    """A note says how many messages are missing"""
    got = m.newest_that_fit(CHAT, 2, words)
    assert got == [{"role": "system", "content": "2 earlier messages were left out."}, CHAT[2]], f"Got: {got}"


def test_no_note():
    """If everything fits, there is no note"""
    got = m.newest_that_fit(CHAT, 6, words)
    assert got == CHAT, f"Got: {got}"


def test_unchanged():
    """The chat itself is not changed"""
    chat = list(CHAT)
    m.newest_that_fit(chat, 2, words)
    assert chat == CHAT
