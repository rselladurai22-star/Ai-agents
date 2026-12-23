import math


def shares(scores, temperature=1.0):
    best = max(scores.values())
    if temperature == 0:
        winners = [word for word, score in scores.items() if score == best]
        return {word: 1 / len(winners) if word in winners else 0.0 for word in scores}
    # Only the differences between scores matter, so the best one can count as 0.
    powers = {word: math.exp((score - best) / temperature) for word, score in scores.items()}
    total = sum(powers.values())
    return {word: power / total for word, power in powers.items()}


if __name__ == "__main__":
    print(shares({"good": 2, "salty": 1}))
    print(shares({"good": 2000, "salty": 1999}))
    print(shares({"good": 2, "salty": 1}, temperature=0))
