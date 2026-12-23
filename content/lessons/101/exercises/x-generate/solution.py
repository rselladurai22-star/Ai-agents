import random


def make(model, choose=random.choice, known=(), tries=20):
    """A pair of a first part and a second part that fits it, and that isn't known yet."""
    for _ in range(tries):
        first = choose(sorted(model))
        made = first + " " + choose(model[first])
        if made not in known:
            return made
    return None


if __name__ == "__main__":
    MODEL = {"green": ["river", "tea"], "old": ["river", "clock"]}
    print(make(MODEL, known=["green tea", "old clock"]))
