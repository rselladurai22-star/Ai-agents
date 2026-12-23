import re

SENT = "My order is late. My parcel is lost. Where is my order? My order is late."


def words_of(text):
    """Used for training and for suggesting, so that both see the same words."""
    return re.findall(r"[a-z]+", text.lower())


def train(text):
    counts = {}
    words = words_of(text)
    for word, following in zip(words, words[1:]):
        after = counts.setdefault(word, {})
        after[following] = after.get(following, 0) + 1
    return counts


def suggest(counts, typed):
    """The most likely next word, or None."""
    words = words_of(typed)
    after = counts.get(words[-1]) if words else None
    return max(after, key=after.get) if after else None


if __name__ == "__main__":
    counts = train(SENT)
    for typed in ("where is my", "My", "Hello, my"):
        print(repr(typed), "->", suggest(counts, typed))
