import math

from words_map import WORDS


def similarity(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


def neighbours(word, words, n):
    """The n other words that are most similar, each with its similarity to two decimals."""
    others = [(w, round(similarity(words[word], words[w]), 2)) for w in words if w != word]
    return sorted(others, key=lambda item: item[1], reverse=True)[:n]


if __name__ == "__main__":
    print(neighbours("cat", WORDS, 2))
