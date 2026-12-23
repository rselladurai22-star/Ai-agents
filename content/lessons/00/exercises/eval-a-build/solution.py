import random

START, END = "^", "$"


def train(names):
    counts = {}
    for name in names:
        letters = [START, *name.lower(), END]
        for a, b in zip(letters, letters[1:]):
            after = counts.setdefault(a, {})
            after[b] = after.get(b, 0) + 1
    return counts


def chances(counts, letter):
    after = counts.get(letter, {})
    total = sum(after.values())
    return {b: n / total for b, n in after.items()}


def make_name(counts, choose, limit=10):
    name, last = "", START
    while len(name) < limit:
        shares = chances(counts, last)
        if not shares:
            break
        last = choose(shares)
        if last == END:
            break
        name += last
    return name.capitalize()


if __name__ == "__main__":
    counts = train(["Mira", "Mina", "Nora", "Rina"])
    print(chances(counts, "^"))
    print(make_name(counts, lambda shares: random.choices(list(shares), list(shares.values()))[0]))
