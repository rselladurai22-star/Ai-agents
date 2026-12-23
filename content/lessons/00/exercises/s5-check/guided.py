import math

from words_map import PAGES


def similarity(a, b):
    lengths = math.hypot(*a) * math.hypot(*b)
    return sum(x * y for x, y in zip(a, b)) / lengths if lengths else 0


def best_page(question, pages, minimum=0.9):
    """The title of the best page, or None if even the best is less similar than minimum."""
    if ___:
        return None
    best = max(pages, key=lambda title: ___)
    return best if ___ else None


if __name__ == "__main__":
    print("refund:", best_page([0.9, 0.2, 0.1], PAGES))
    print("a bit of everything but delivery:", best_page([0.7, 0.0, 0.7], PAGES))
