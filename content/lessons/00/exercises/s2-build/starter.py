from collections import Counter


def count_pairs(words):
    """How often do two pieces stand next to each other?

    words is a list of words, each a list of pieces: [["l", "o", "w"], ["l", "o"]]
    Return {("l", "o"): 2, ("o", "w"): 1}. A pair never crosses from one word to the next.
    """
    pairs = Counter()
    ...
    return pairs


def join_pair(pieces, pair):
    """Join every place where the pair occurs, from left to right. Return a new list."""
    out, i = [], 0
    while i < len(pieces):
        # If this piece and the next are the pair, add them joined and move on by 2.
        # Otherwise add this piece and move on by 1.
        ...
        i += 1
    return out


def learn(text, joins):
    """Start from single characters. Join the most common pair, again and again."""
    words = [list(word) for word in text.split()]
    learned = []
    for _ in range(joins):
        pairs = count_pairs(words)
        if not pairs:
            break
        best = max(pairs, key=pairs.get)
        learned.append(best[0] + best[1])
        words = [join_pair(pieces, best) for pieces in words]
    return learned, words


if __name__ == "__main__":
    learned, words = learn("low low lower lowest new newer", 6)
    print("learned:", learned)
    print("words:  ", words)
