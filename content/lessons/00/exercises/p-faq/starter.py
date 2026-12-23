import math

from words_map import WORDS

FAQ = {
    "Can I bring my dog?": "Yes, dogs are welcome in the garden.",
    "What soup is there today?": "Tomato, and there is always pizza.",
    "How do I get here by train?": "Leave at the airport stop.",
}


def similarity(a, b):
    lengths = math.hypot(*a) * math.hypot(*b)
    return sum(x * y for x, y in zip(a, b)) / lengths if lengths else 0


def meaning_of(text, words):
    """The average of the numbers of the words it knows. None if it knows none of them.

    Ignore capitals, and signs such as ? and , at the end of a word.
    """
    ...


def answer(question, faq, words):
    """The answer that belongs to the most similar question in the FAQ, or None."""
    ...


if __name__ == "__main__":
    for q in ("Is a kitten allowed?", "Do you have PIZZA?", "What time is it?"):
        print(q, "->", answer(q, FAQ, WORDS))
