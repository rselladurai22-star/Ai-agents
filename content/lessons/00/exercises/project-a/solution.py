import random
import re

from replies import NEWER, SENT


def words_of(text):
    """Small letters only. A full stop, ? or ! is a word of its own."""
    return re.findall(r"[a-z0-9']+|[.?!]", text.lower())


def train(replies):
    """Count what comes after one word, and after two."""
    model = {}
    for reply in replies:
        words = words_of(reply)
        for i in range(1, len(words)):
            for size in (1, 2):
                if i >= size:
                    after = model.setdefault(tuple(words[i - size:i]), {})
                    after[words[i]] = after.get(words[i], 0) + 1
    return model


def options_after(model, words):
    """The counts for the last two words, or else for the last one."""
    return model.get(tuple(words[-2:])) or model.get(tuple(words[-1:])) or {}


def suggest(model, typed, how_many=3):
    """The most likely next words, best first."""
    after = options_after(model, words_of(typed))
    total = sum(after.values())
    ranked = sorted(after, key=lambda w: (-after[w], w))
    return [(w, after[w] / total) for w in ranked[:how_many]]


def write(model, typed, temperature, rng, limit=12):
    """Continue typed until the end of a sentence."""
    words = words_of(typed)
    for _ in range(limit):
        options = suggest(model, " ".join(words), how_many=1000)
        if not options:
            break
        if temperature == 0:
            word = options[0][0]
        else:
            weights = [(share / options[0][1]) ** (1 / temperature) for _, share in options]
            word = rng.choices([w for w, _ in options], weights)[0]
        words.append(word)
        if word in ".?!":
            break
    return " ".join(words)


def score(model, replies):
    """The share of words that were in the top three suggestions."""
    right = total = 0
    for reply in replies:
        words = words_of(reply)
        for i in range(1, len(words)):
            best = [w for w, _ in suggest(model, " ".join(words[:i]))]
            right += words[i] in best
            total += 1
    return right / total if total else 0


if __name__ == "__main__":
    model = train(SENT)
    for typed in ("Thank", "Your order", "We are"):
        print(repr(typed), "->", suggest(model, typed))
    rng = random.Random(1)
    print(write(model, "Your", 0, rng))
    print(write(model, "Your", 1, rng))
    print("score on newer replies:", score(model, NEWER))
