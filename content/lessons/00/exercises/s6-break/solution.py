def rough_count(text):
    """About one token for each word, which is close enough here."""
    return len(text.split())


def prepare(system, messages, limit, count):
    """Always keep the instructions. Leave out the oldest messages until the rest fits."""
    room = limit - count(system)
    kept = list(messages)
    while kept and sum(count(m["content"]) for m in kept) > room:
        kept.pop(0)
    # A chat that starts with an answer has lost its question.
    while kept and kept[0]["role"] == "assistant":
        kept.pop(0)
    if room < 0 or (messages and not kept):
        raise ValueError("The instructions and the newest message don't fit.")
    return [{"role": "system", "content": system}] + kept


if __name__ == "__main__":
    chat = []
    for n in range(1, 5):
        chat.append({"role": "user", "content": f"Question {n} about my order"})
        print(n, prepare("Always answer in French.", chat, 20, rough_count)[0])
        chat.append({"role": "assistant", "content": f"Answer {n}"})
