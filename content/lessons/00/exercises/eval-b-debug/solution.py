def keep_top(options, k):
    """Keep only the k most likely words."""
    kept = sorted(options, key=options.get, reverse=True)[:k]
    total = sum(options[word] for word in kept)
    return {word: options[word] / total for word in kept}


def pick(options, r):
    """r is a random number from 0 up to 1."""
    reached = 0
    for word, share in options.items():
        reached += share
        if r < reached:
            return word
    return word


if __name__ == "__main__":
    options = {"tea": 0.4, "coffee": 0.2, "water": 0.2, "juice": 0.1, "milk": 0.1}
    top = keep_top(options, 2)
    print(top)
    answers = [pick(top, i / 100) for i in range(100)]
    print({word: answers.count(word) for word in top})
