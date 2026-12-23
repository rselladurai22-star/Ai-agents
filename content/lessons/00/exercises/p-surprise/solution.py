import math

GUESSES = {"the": {"cat": 0.5, "dog": 0.5}, "cat": {"sat": 0.25, "ate": 0.75}, "sat": {"down": 1.0}}


def surprise(guesses, text):
    """How surprised is a model by this text, on average for each word after the first?"""
    words = text.split()
    pairs = list(zip(words, words[1:]))
    if not pairs:
        return 0
    shares = [guesses.get(before, {}).get(word, 0.001) for before, word in pairs]
    return sum(-math.log2(share) for share in shares) / len(pairs)


if __name__ == "__main__":
    print(surprise(GUESSES, "the cat sat down"))
    print(surprise(GUESSES, "down sat cat the"))
