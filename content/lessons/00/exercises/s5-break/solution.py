import math

from words_map import PAGES


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def similarity(a, b):
    lengths = math.sqrt(dot(a, a)) * math.sqrt(dot(b, b))
    # -2 is below every possible similarity, so an empty page comes last.
    return dot(a, b) / lengths if lengths else -2


def search(question, pages):
    """The titles of the pages, best match first."""
    return sorted(pages, key=lambda title: similarity(question, pages[title]), reverse=True)


if __name__ == "__main__":
    questions = {"I want a refund": [0.9, 0.2, 0.1], "Where is my delivery?": [0.1, 0.9, 0.1]}
    for text, numbers in questions.items():
        print(text, "->", search(numbers, PAGES))
