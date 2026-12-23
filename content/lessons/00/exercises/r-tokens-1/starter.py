def split_report(text, limit, count):
    """Split a long report into parts of at most limit tokens each.

    count(text) gives the number of tokens. Never cut a word, lose a word or change the order.
    A single word that is over the limit gets a part of its own. Put as much as fits in each part.
    """
    ...


if __name__ == "__main__":
    print(split_report("sales rose in May and fell in June", 12, len))
