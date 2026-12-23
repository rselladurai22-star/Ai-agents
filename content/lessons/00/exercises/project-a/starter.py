import random
import re

from replies import NEWER, SENT


def words_of(text):
    """Small letters only. A full stop, ? or ! is a word of its own."""
    return re.findall(r"[a-z0-9']+|[.?!]", text.lower())


def train(replies):
    """TODO 1 (Section 3). Count what comes after one word, and after two.

    Return a dictionary: ("thank",) -> {"you": 3}, ("thank", "you") -> {"for": 3}
    Never count from the end of one reply into the next.
    """
    ...


def suggest(model, typed, how_many=3):
    """TODO 2 (Sections 3 and 4). The most likely next words, best first: [("for", 1.0), ...]

    Look at the last two words. If that pair was never seen, look at the last word.
    Shares are out of everything that followed. For equal shares, use alphabetical order.
    Return [] if nothing is known.
    """
    ...


def write(model, typed, temperature, rng, limit=12):
    """TODO 3 (Section 4). Continue typed until a . ? or !, or for at most limit words.

    At temperature 0, always take the first suggestion. Otherwise choose at random with rng.choices.
    Give each word the weight (share / best) ** (1 / temperature), where best is the largest share.
    Return the words, joined by spaces.
    """
    ...


def score(model, replies):
    """TODO 4 (Section 1). For every word after the first in each reply: is it in the top three suggestions?

    Return the share that is, from 0 to 1. Use replies that the model has not learned from.
    """
    ...


if __name__ == "__main__":
    model = train(SENT)
    for typed in ("Thank", "Your order", "We are"):
        print(repr(typed), "->", suggest(model, typed))
    rng = random.Random(1)
    print(write(model, "Your", 0, rng))
    print(write(model, "Your", 1, rng))
    print("score on newer replies:", score(model, NEWER))
