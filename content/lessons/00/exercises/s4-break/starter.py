import math


def shares(scores, temperature=1.0):
    powers = {word: math.exp(score / temperature) for word, score in scores.items()}
    total = sum(powers.values())
    return {word: power / total for word, power in powers.items()}


if __name__ == "__main__":
    print(shares({"good": 2, "salty": 1}))
    print(shares({"good": 2000, "salty": 1999}))
    print(shares({"good": 2, "salty": 1}, temperature=0))
