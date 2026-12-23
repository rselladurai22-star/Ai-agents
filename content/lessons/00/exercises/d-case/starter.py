import re

SENT = "My order is late. My parcel is lost. Where is my order? My order is late."


def train(text):
    counts = {}
    words = re.findall(r"[a-z]+", text.lower())
    for word, following in zip(words, words[1:]):
        after = counts.setdefault(word, {})
        after[following] = after.get(following, 0) + 1
    return counts


def suggest(counts, typed):
    """The most likely next word, or None."""
    after = counts.get(typed.split()[-1])
    return max(after, key=after.get) if after else None


if __name__ == "__main__":
    counts = train(SENT)
    for typed in ("where is my", "My", "Hello, my"):
        print(repr(typed), "->", suggest(counts, typed))
