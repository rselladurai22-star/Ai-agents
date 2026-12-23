import math

# How much is each word about money, and about water? Other words count as [0, 0].
MEANING = {"bank": [1, 1], "river": [0, 3], "money": [3, 0], "paid": [2, 0]}


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def softmax(scores):
    """The same step as in Section 4: scores become shares that add up to 1."""
    powers = [math.exp(s - max(scores)) for s in scores]
    return [p / sum(powers) for p in powers]


def attend(word, sentence, meaning):
    """Let word look at every word in the sentence, itself included."""
    numbers = [meaning.get(w, [0, 0]) for w in sentence]
    scores = [dot(meaning.get(word, [0, 0]), n) for n in numbers]
    weights = softmax(scores)
    mixed = [sum(weight * n[i] for weight, n in zip(weights, numbers)) for i in range(2)]
    return weights, mixed


if __name__ == "__main__":
    for text in ("she sat on the river bank", "she paid money into the bank"):
        weights, mixed = attend("bank", text.split(), MEANING)
        print(text, [round(w, 2) for w in weights], "->", [round(x, 2) for x in mixed])
