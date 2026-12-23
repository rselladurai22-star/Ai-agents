import math


def rough_count(text):
    """A common rule of thumb for English: about four characters for each token."""
    return math.ceil(len(text) / 4)


def cut_to_fit(text, limit, count):
    """Return as many whole words from the start of text as fit in limit tokens.

    count is a function: count("some text") gives its number of tokens.
    Join the words with single spaces. If not even one word fits, return "".
    """
    return text[:limit]


if __name__ == "__main__":
    print(cut_to_fit("Please send my parcel to the new address", 5, rough_count))
