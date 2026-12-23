def top(counts, word, n):
    """The n words that follow most often, each with its share of all the times."""
    after = counts.get(word, {})
    total = sum(after.values())
    best = sorted(after, key=after.get, reverse=True)[:n]
    return [(w, after[w] / total) for w in best]


if __name__ == "__main__":
    print(top({"the": {"cat": 4, "dog": 3, "rug": 1}}, "the", 2))
