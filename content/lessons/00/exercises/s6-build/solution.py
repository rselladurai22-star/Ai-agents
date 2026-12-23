def rough_count(text):
    """About one token for each word, which is close enough here."""
    return len(text.split())


CHAT = [
    {"role": "user", "content": "My name is Ada."},
    {"role": "assistant", "content": "Hello Ada!"},
    {"role": "user", "content": "I am allergic to nuts."},
    {"role": "assistant", "content": "I will remember that."},
    {"role": "user", "content": "Suggest a dessert."},
]


def to_script(messages):
    """Write the chat as one text, with a line for each message, ready for the assistant's turn."""
    lines = [f"{m['role']}: {m['content']}" for m in messages]
    return "\n".join(lines + ["assistant:"])


def newest_that_fit(messages, limit, count):
    """Keep the newest messages whose contents fit in limit tokens, in their original order."""
    kept = []
    for message in reversed(messages):
        limit = limit - count(message["content"])
        if limit < 0:
            break
        kept.insert(0, message)
    return kept


if __name__ == "__main__":
    print(to_script(CHAT))
    print()
    print("With room for 12 tokens:")
    print(to_script(newest_that_fit(CHAT, 12, rough_count)))
