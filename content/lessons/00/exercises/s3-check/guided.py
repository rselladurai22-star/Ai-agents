FOLLOWING = {"the": "cat", "cat": "sat", "sat": "down", "down": "."}


def write(next_word, start, limit=20):
    """Continue start one word at a time."""
    text = start
    for _ in range(___):
        word = next_word(___)
        if ___:
            break
        text = ___
        if ___:
            break
    return text


if __name__ == "__main__":
    print(write(lambda text: FOLLOWING.get(text.split()[-1]), "the"))
