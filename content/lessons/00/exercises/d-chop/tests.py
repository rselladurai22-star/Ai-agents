import your_code as m


def words(text):
    return len(text.split())


def _chat(n):
    return [{"role": "system", "content": "a b"}] + [{"role": "user" if i % 2 == 0 else "assistant", "content": f"m{i} x"} for i in range(n)]


def test_room():
    """However long the chat is, there is room for the whole reply"""
    for n in (1, 5, 9, 31):
        sent = m.prepare(_chat(n), 20, 8, words)
        left = 20 - sum(words(x["content"]) for x in sent)
        assert left >= 8, f"With {n} messages, only {left} tokens are left for a reply that needs 8."


def test_not_too_much():
    """Nothing is left out that would have fitted"""
    sent = m.prepare(_chat(31), 20, 8, words)
    assert len(sent) == 6, f"12 tokens can be sent: the instructions and 5 messages of 2. You sent {len(sent)} messages in all."


def test_order():
    """The instructions and the newest messages stay"""
    sent = m.prepare(_chat(31), 20, 8, words)
    assert sent[0]["content"] == "a b" and sent[-1]["content"] == "m30 x", f"Got: {[x['content'] for x in sent]}"


def test_short():
    """A short chat is sent whole"""
    assert m.prepare(_chat(3), 20, 8, words) == _chat(3)
