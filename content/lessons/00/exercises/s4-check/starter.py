def keep_likely(options, p):
    """Keep only the most likely words.

    options holds shares: {"good": 0.5, "salty": 0.25, ...}
    Take words from the most likely down, until their shares add up to at least p.
    Then rescale what you kept, so that it adds up to 1 again.
    """
    ...


if __name__ == "__main__":
    print(keep_likely({"good": 0.5, "salty": 0.25, "strange": 0.125, "purple": 0.125}, 0.75))
