import math


def shares(scores, temperature=1.0):
    """Scores become shares. A low temperature should favour the best word."""
    best = max(scores.values())
    powers = {word: math.exp((score - best) / temperature) for word, score in scores.items()}
    total = sum(powers.values())
    return {word: power / total for word, power in powers.items()}


def report(scores):
    for temperature in (0.2, 1, 2):
        print(temperature, {w: round(s, 2) for w, s in shares(scores, temperature).items()})


if __name__ == "__main__":
    report({"Paris": 3, "Lyon": 1, "Rome": 0})
