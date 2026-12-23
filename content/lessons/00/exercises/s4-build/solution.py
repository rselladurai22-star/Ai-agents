import math
import random


def shares(scores, temperature=1.0):
    """Turn scores such as {"good": 2, "salty": 1} into shares that add up to 1."""
    powers = {word: math.exp(score / temperature) for word, score in scores.items()}
    total = sum(powers.values())
    return {word: power / total for word, power in powers.items()}


def pick(options, r):
    """Choose a word. r is a random number from 0 up to 1."""
    reached = 0
    for word, share in options.items():
        reached = reached + share
        if r < reached:
            return word
    return word  # the shares can add up to a hair less than 1


if __name__ == "__main__":
    scores = {"good": 2, "salty": 1, "strange": 0}
    for temperature in (0.5, 1, 2):
        options = shares(scores, temperature)
        answers = [pick(options, random.random()) for _ in range(12)]
        print(temperature, {w: round(s, 2) for w, s in options.items()}, answers)
