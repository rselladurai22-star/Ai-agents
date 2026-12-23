FOLLOWING = {"the": "cat", "cat": "sat", "sat": "down", "down": "."}


def write(next_word, start, limit=20):
    """Continue start one word at a time."""
    text = start
    for _ in range(limit):
        word = next_word(text)
        if word is None:
            break
        text = text + " " + word
        if word == ".":
            break
    return text


if __name__ == "__main__":
    print(write(lambda text: FOLLOWING.get(text.split()[-1]), "the"))
