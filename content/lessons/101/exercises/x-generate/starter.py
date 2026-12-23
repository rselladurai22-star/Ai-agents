import random


def make(model, choose=random.choice):
    """A pair of a first part and a second part that fits it."""
    first = choose(sorted(model))
    return first + " " + choose(model[first])


if __name__ == "__main__":
    MODEL = {"green": ["river", "tea"], "old": ["river", "clock"]}
    print(make(MODEL))
