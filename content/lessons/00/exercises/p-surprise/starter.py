import math

GUESSES = {"the": {"cat": 0.5, "dog": 0.5}, "cat": {"sat": 0.25, "ate": 0.75}, "sat": {"down": 1.0}}


def surprise(guesses, text):
    """How surprised is a model by this text, on average for each word after the first?

    The surprise at one word is -math.log2(share), where share is what the model gave
    that word after the word before it. A share of 1 is no surprise, 0.5 is 1, 0.25 is 2.
    For a word it gave no share, use 0.001. A text with fewer than two words gives 0.
    """
    ...


if __name__ == "__main__":
    print(surprise(GUESSES, "the cat sat down"))
    print(surprise(GUESSES, "down sat cat the"))
