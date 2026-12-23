from tiny_text import PETS


def train(text):
    """For every word, count the words that come right after it.

    train("a b a c a b") gives {"a": {"b": 2, "c": 1}, "b": {"a": 1}, "c": {"a": 1}}
    """
    counts = {}
    words = text.split()
    ...
    return counts


def chances(counts, word):
    """Turn the counts after a word into shares that add up to 1. {} for a word it never saw."""
    ...


def most_likely(counts, word):
    """The word with the largest share, or None for a word it never saw."""
    ...


if __name__ == "__main__":
    counts = train(PETS)
    print("after 'the':", chances(counts, "the"))
    print("after 'sat':", chances(counts, "sat"))
    print("most likely after 'the':", most_likely(counts, "the"))
