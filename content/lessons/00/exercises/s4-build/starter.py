import math
import random


def shares(scores, temperature=1.0):
    """Turn scores such as {"good": 2, "salty": 1} into shares that add up to 1.

    Divide each score by the temperature, take math.exp of that,
    then divide each result by the total.
    """
    ...


def pick(options, r):
    """Choose a word. r is a random number from 0 up to 1.

    Walk along the shares, adding them up, and stop at the first word whose total passes r.
    """
    ...


if __name__ == "__main__":
    scores = {"good": 2, "salty": 1, "strange": 0}
    for temperature in (0.5, 1, 2):
        options = shares(scores, temperature)
        answers = [pick(options, random.random()) for _ in range(12)]
        print(temperature, {w: round(s, 2) for w, s in options.items()}, answers)
