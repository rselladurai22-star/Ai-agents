def average_length(text, encode):
    """How many characters does one token hold, on average? This works for one text."""
    return len(text) / len(encode(text))


def by_bytes(text):
    """A very simple encoder: one token for each byte."""
    return list(text.encode())


if __name__ == "__main__":
    print(average_length("Where is my order?", by_bytes))
