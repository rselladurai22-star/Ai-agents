def most_likely(counts, word):
    """The word that follows most often, or None. This works."""
    after = counts.get(word, {})
    return max(after, key=after.get) if after else None


if __name__ == "__main__":
    print(most_likely({"the": {"cat": 4, "dog": 3, "rug": 1}}, "the"))
