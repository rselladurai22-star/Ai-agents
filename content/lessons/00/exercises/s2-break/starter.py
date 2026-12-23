# Numbers from 256 up stand for these pieces. Numbers below 256 stand for single bytes.
PIECES = [" ", "where", "is", "my", "order", "parcel", "parcels", "the"]


def encode(text):
    """Turn text into numbers."""
    numbers = []
    for i, word in enumerate(text.split(" ")):
        if i:
            numbers.append(256)
        numbers.append(256 + PIECES.index(word) if word in PIECES else ord("?"))
    return numbers


def decode(numbers):
    """This works. It turns pieces and bytes back into text."""
    return b"".join(PIECES[n - 256].encode() if n >= 256 else bytes([n]) for n in numbers).decode()


if __name__ == "__main__":
    for text in ("where is order ORD-77", "where is order ORD-78", "where is Zoë"):
        print(encode(text), "->", decode(encode(text)))
