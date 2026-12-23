def compare(texts, encode):
    """Characters for each token, for every language, cheapest language first."""
    lengths = {language: round(len(text) / len(encode(text)), 2) for language, text in texts.items() if text}
    return dict(sorted(lengths.items(), key=lambda item: item[1], reverse=True))


def by_bytes(text):
    """A very simple encoder: one token for each byte."""
    return list(text.encode())


if __name__ == "__main__":
    print(compare({"English": "Where is my order?", "Greek": "Πού είναι η παραγγελία μου;", "Japanese": "注文はどこですか"}, by_bytes))
