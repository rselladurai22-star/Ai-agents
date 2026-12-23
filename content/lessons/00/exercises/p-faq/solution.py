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
    """The average of the numbers of the words it knows. None if it knows none of them."""
    known = [words[w] for w in (word.strip("?!.,").lower() for word in text.split()) if w in words]
    if not known:
        return None
    return [sum(column) / len(known) for column in zip(*known)]


def answer(question, faq, words):
    """The answer that belongs to the most similar question in the FAQ, or None."""
    asked = meaning_of(question, words)
    stored = {q: meaning_of(q, words) for q in faq}
    stored = {q: numbers for q, numbers in stored.items() if numbers}
    if asked is None or not stored:
        return None
    return faq[max(stored, key=lambda q: similarity(asked, stored[q]))]


if __name__ == "__main__":
    for q in ("Is a kitten allowed?", "Do you have PIZZA?", "What time is it?"):
        print(q, "->", answer(q, FAQ, WORDS))
