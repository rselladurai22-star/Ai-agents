import math


def rough_count(text):
    """A common rule of thumb for English: about four characters for each token."""
    return math.ceil(len(text) / 4)


def cut_to_fit(text, limit, count):
    """Return as many whole words from the start of text as fit in limit tokens."""
    words = text.split()
    while words and count(" ".join(words)) > limit:
        words.pop()
    return " ".join(words)


if __name__ == "__main__":
    print(cut_to_fit("Please send my parcel to the new address", 5, rough_count))
