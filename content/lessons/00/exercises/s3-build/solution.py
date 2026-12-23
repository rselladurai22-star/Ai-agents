from tiny_text import PETS


def train(text):
    """For every word, count the words that come right after it."""
    counts = {}
    words = text.split()
    for word, following in zip(words, words[1:]):
        after = counts.setdefault(word, {})
        after[following] = after.get(following, 0) + 1
    return counts


def chances(counts, word):
    """Turn the counts after a word into shares that add up to 1. {} for a word it never saw."""
    after = counts.get(word, {})
    total = sum(after.values())
    return {w: n / total for w, n in after.items()}


def most_likely(counts, word):
    """The word with the largest share, or None for a word it never saw."""
    shares = chances(counts, word)
    return max(shares, key=shares.get) if shares else None


if __name__ == "__main__":
    counts = train(PETS)
    print("after 'the':", chances(counts, "the"))
    print("after 'sat':", chances(counts, "sat"))
    print("most likely after 'the':", most_likely(counts, "the"))
