def rough_count(text):
    return len(text.split())


def prepare(messages, window, reply_tokens, count):
    """Leave out the oldest messages, but never the first. Keep reply_tokens free for the reply."""
    first, rest = messages[0], messages[1:]
    while rest and count(first["content"]) + sum(count(m["content"]) for m in rest) > window - reply_tokens:
        rest = rest[1:]
    return [first] + rest


def room_for_reply(sent, window, count):
    """What is left for the reply, once everything sent is in the window."""
    return window - sum(count(m["content"]) for m in sent)


if __name__ == "__main__":
    chat = [{"role": "system", "content": "Be helpful and polite"}]
    for n in range(6):
        chat += [{"role": "user", "content": "please tell me more about it"}, {"role": "assistant", "content": "here is some more about that"}]
        sent = prepare(chat[:-1], 40, 12, rough_count)
        print(f"question {n + 1}: room for a reply of {room_for_reply(sent, 40, rough_count)} tokens")
