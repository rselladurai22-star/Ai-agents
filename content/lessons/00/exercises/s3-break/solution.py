from collections import Counter

from tiny_text import CAPITALS


def guess(text, so_far):
    """Guess the next word, from the longest part of so_far that occurs in text."""
    words, start = text.split(), so_far.split()
    for size in range(len(start), 0, -1):
        context = start[-size:]
        found = Counter(words[i + size] for i in range(len(words) - size) if words[i:i + size] == context)
        if found:
            return found.most_common(1)[0][0]
    return None


if __name__ == "__main__":
    for start in ("paris is the capital of", "rome is the capital of", "madrid is the capital of"):
        print(start, "->", guess(CAPITALS, start))
