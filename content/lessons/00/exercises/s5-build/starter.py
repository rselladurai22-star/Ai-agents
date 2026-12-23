import math

from words_map import WORDS


def dot(a, b):
    """Multiply the two lists number by number, and add up the results."""
    ...


def similarity(a, b):
    """How far two lists point the same way: dot(a, b) divided by both lengths.

    The length of a list is math.sqrt(dot(a, a)). 1 means the same direction.
    """
    ...


def closest(word, words):
    """The other word whose meaning is most similar."""
    ...


if __name__ == "__main__":
    print("cat and kitten:", similarity(WORDS["cat"], WORDS["kitten"]))
    print("cat and train: ", similarity(WORDS["cat"], WORDS["train"]))
    for word in WORDS:
        print(word, "->", closest(word, WORDS))
