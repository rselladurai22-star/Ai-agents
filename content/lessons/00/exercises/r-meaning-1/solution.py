import math


def similarity(a, b):
    lengths = math.hypot(*a) * math.hypot(*b)
    return sum(x * y for x, y in zip(a, b)) / lengths if lengths else 0


def duplicates(articles, minimum):
    """Find news articles that probably tell the same story."""
    titles = list(articles)
    return [(a, b) for i, a in enumerate(titles) for b in titles[i + 1:] if similarity(articles[a], articles[b]) >= minimum]


if __name__ == "__main__":
    print(duplicates({"Storm hits coast": [0.9, 0.1], "Cup final tonight": [0.0, 1.0], "Coast battered by storm": [1.8, 0.3]}, 0.95))
