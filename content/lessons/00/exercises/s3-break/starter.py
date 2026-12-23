from collections import Counter

from tiny_text import CAPITALS


def guess(text, so_far):
    """Guess the next word from what followed the same words in text."""
    words = text.split()
    context = so_far.split()[-1:]
    found = Counter(words[i + 1] for i in range(len(words) - 1) if words[i:i + 1] == context)
    return found.most_common(1)[0][0] if found else None


if __name__ == "__main__":
    for start in ("paris is the capital of", "rome is the capital of", "madrid is the capital of"):
        print(start, "->", guess(CAPITALS, start))
