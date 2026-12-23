FOLLOWING = {"the": "cat", "cat": "sat", "sat": "down", "down": "."}


def write(next_word, start, limit=20):
    """Continue start one word at a time.

    next_word is a function: next_word("the cat") gives the next word, or None.
    Each time, give it everything written so far. Stop after a full stop,
    when it returns None, or when you have added limit words. Return the whole text.
    """
    ...


if __name__ == "__main__":
    print(write(lambda text: FOLLOWING.get(text.split()[-1]), "the"))
