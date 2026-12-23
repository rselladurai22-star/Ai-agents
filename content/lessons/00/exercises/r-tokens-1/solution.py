def split_report(text, limit, count):
    """Split a long report into parts of at most limit tokens each."""
    parts, part = [], []
    for word in text.split():
        if part and count(" ".join(part + [word])) > limit:
            parts.append(" ".join(part))
            part = []
        part.append(word)
    return parts + [" ".join(part)] if part else parts


if __name__ == "__main__":
    print(split_report("sales rose in May and fell in June", 12, len))
