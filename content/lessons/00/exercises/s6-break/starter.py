def rough_count(text):
    """About one token for each word, which is close enough here."""
    return len(text.split())


def prepare(system, messages, limit, count):
    """Put the instructions first, then leave out the oldest until it all fits."""
    kept = [{"role": "system", "content": system}] + messages
    while sum(count(m["content"]) for m in kept) > limit:
        kept.pop(0)
    return kept


if __name__ == "__main__":
    chat = []
    for n in range(1, 5):
        chat.append({"role": "user", "content": f"Question {n} about my order"})
        print(n, prepare("Always answer in French.", chat, 20, rough_count)[0])
        chat.append({"role": "assistant", "content": f"Answer {n}"})
