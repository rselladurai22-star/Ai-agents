def agree(answers):
    """You asked a model the same question several times. What did it say most, and how often?

    Capitals and spaces at the ends don't matter. Return (answer, share), with the answer in small letters.
    If two answers are equally common at the top, return (None, share). For no answers, return (None, 0).
    """
    ...


if __name__ == "__main__":
    print(agree(["42", "42 ", "41", "42"]))
    print(agree(["Yes", "no"]))
