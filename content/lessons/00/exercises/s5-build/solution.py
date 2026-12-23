import math

from words_map import WORDS


def dot(a, b):
    """Multiply the two lists number by number, and add up the results."""
    return sum(x * y for x, y in zip(a, b))


def similarity(a, b):
    """How far two lists point the same way: dot(a, b) divided by both lengths."""
    return dot(a, b) / (math.sqrt(dot(a, a)) * math.sqrt(dot(b, b)))


def closest(word, words):
    """The other word whose meaning is most similar."""
    others = [w for w in words if w != word]
    return max(others, key=lambda w: similarity(words[word], words[w]))


if __name__ == "__main__":
    print("cat and kitten:", similarity(WORDS["cat"], WORDS["kitten"]))
    print("cat and train: ", similarity(WORDS["cat"], WORDS["train"]))
    for word in WORDS:
        print(word, "->", closest(word, WORDS))
