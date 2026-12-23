from collections import Counter


def count_pairs(words):
    """How often do two pieces stand next to each other?"""
    pairs = Counter()
    for pieces in words:
        for pair in zip(pieces, pieces[1:]):
            pairs[pair] += 1
    return pairs


def join_pair(pieces, pair):
    """Join every place where the pair occurs, from left to right. Return a new list."""
    out, i = [], 0
    while i < len(pieces):
        if tuple(pieces[i:i + 2]) == pair:
            out.append(pieces[i] + pieces[i + 1])
            i += 2
        else:
            out.append(pieces[i])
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
