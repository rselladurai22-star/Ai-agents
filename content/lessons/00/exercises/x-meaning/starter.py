import math

from words_map import WORDS


def similarity(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


def closest(word, words):
    """The other word that is most similar. This works."""
    return max((w for w in words if w != word), key=lambda w: similarity(words[word], words[w]))


if __name__ == "__main__":
    print(closest("cat", WORDS))
