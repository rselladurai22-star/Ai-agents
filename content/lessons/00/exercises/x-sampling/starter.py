import random

OPTIONS = {"good": 0.6, "salty": 0.3, "strange": 0.1}


def ask():
    """One answer, chosen at random. This works."""
    return random.choices(list(OPTIONS), list(OPTIONS.values()))[0]


if __name__ == "__main__":
    print(ask())
