def keep_likely(options, p):
    """Keep only the most likely words."""
    kept, reached = {}, 0
    for word in ___:
        kept[word] = options[word]
        reached = ___
        if ___:
            break
    return {word: ___ for word, share in kept.items()}


if __name__ == "__main__":
    print(keep_likely({"good": 0.5, "salty": 0.25, "strange": 0.125, "purple": 0.125}, 0.75))
