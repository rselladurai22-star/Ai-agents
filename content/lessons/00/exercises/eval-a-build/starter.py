import random

START, END = "^", "$"


def train(names):
    """Count which letter follows which. Every name begins after START and is followed by END.

    train(["Bo"]) gives {"^": {"b": 1}, "b": {"o": 1}, "o": {"$": 1}}. Use small letters.
    """
    ...


def chances(counts, letter):
    """The shares of what follows a letter. {} for a letter it never saw."""
    ...


def make_name(counts, choose, limit=10):
    """Begin at START. Each time, choose(shares) returns the next letter.

    Stop at END, which is not part of the name, or after limit letters.
    Return the name with a capital first letter.
    """
    ...


if __name__ == "__main__":
    counts = train(["Mira", "Mina", "Nora", "Rina"])
    print(chances(counts, "^"))
    print(make_name(counts, lambda shares: random.choices(list(shares), list(shares.values()))[0]))
