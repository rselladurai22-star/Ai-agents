def newest_that_fit(messages, limit, count):
    """Keep the newest messages that fit. If any were left out, begin with a note that says how many."""
    kept = []
    for message in reversed(messages):
        limit -= count(message["content"])
        if limit < 0:
            break
        kept.insert(0, message)
    missing = len(messages) - len(kept)
    if missing:
        kept.insert(0, {"role": "system", "content": f"{missing} earlier messages were left out."})
    return kept


if __name__ == "__main__":
    chat = [{"role": "user", "content": "one two three"}, {"role": "assistant", "content": "four"}, {"role": "user", "content": "five six"}]
    print(newest_that_fit(chat, 3, lambda text: len(text.split())))
