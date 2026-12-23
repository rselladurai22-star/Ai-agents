import random
from collections import Counter

OPTIONS = {"good": 0.6, "salty": 0.3, "strange": 0.1}


def ask():
    """One answer, chosen at random. This works."""
    return random.choices(list(OPTIONS), list(OPTIONS.values()))[0]


def ask_many(ask_once, times):
    """Ask many times. Return each answer with its share, the most common first."""
    found = Counter(ask_once() for _ in range(times))
    return {answer: n / times for answer, n in found.most_common()}


if __name__ == "__main__":
    print(ask_many(ask, 1000))
