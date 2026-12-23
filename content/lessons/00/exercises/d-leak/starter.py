ROWS = [
    ("Where is my parcel?", "delivery"), ("I want my money back", "refund"),
    ("where is my parcel?", "delivery"), ("Can I return this?", "refund"),
    ("Is it on its way?", "delivery"), ("I want my  money back", "refund"),
    ("When does it arrive?", "delivery"), ("i want my money back", "refund"),
]


def split(rows):
    """Keep every fourth row for testing, and practise on the others."""
    test = rows[3::4]
    practice = [row for i, row in enumerate(rows) if i % 4 != 3]
    return practice, test


def same(text):
    return " ".join(text.lower().split())


def accuracy(practice, test):
    """This model only knows texts that it has seen. It should do badly on new ones."""
    known = {same(text): label for text, label in practice}
    return sum(known.get(same(text)) == label for text, label in test) / len(test)


if __name__ == "__main__":
    practice, test = split(ROWS)
    print("tested on:", test)
    print("right:", accuracy(practice, test))
