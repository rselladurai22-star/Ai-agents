def mistakes(line, examples):
    return sum((value >= line) != answer for value, answer in examples)


def learn(examples):
    """The line with the fewest mistakes, from the values in the examples."""
    return min((value for value, _ in examples), key=lambda line: mistakes(line, examples))


if __name__ == "__main__":
    print(learn([(10, False), (20, False), (40, True), (50, True)]))
