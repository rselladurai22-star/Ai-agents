# Numbers from 256 up stand for these pieces. Numbers below 256 stand for single bytes.
PIECES = [" ", "where", "is", "my", "order", "parcel", "parcels", "the"]


def encode(text):
    """Turn text into numbers. What isn't a known piece becomes bytes, so nothing is lost."""
    numbers = []
    while text:
        known = [p for p in PIECES if text.startswith(p)]
        if known:
            best = max(known, key=len)
            numbers.append(256 + PIECES.index(best))
        else:
            best = text[0]
            numbers.extend(best.encode())
        text = text[len(best):]
    return numbers


def decode(numbers):
    """This works. It turns pieces and bytes back into text."""
    return b"".join(PIECES[n - 256].encode() if n >= 256 else bytes([n]) for n in numbers).decode()


if __name__ == "__main__":
    for text in ("where is order ORD-77", "where is order ORD-78", "where is Zoë"):
        print(encode(text), "->", decode(encode(text)))
