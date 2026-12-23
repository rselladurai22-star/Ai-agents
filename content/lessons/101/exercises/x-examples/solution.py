def mistakes(line, examples):
    return sum((value >= line) != answer for value, answer in examples)


def learn(examples):
    """Half-way between the best line and the value just below it."""
    line = min((value for value, _ in examples), key=lambda line: mistakes(line, examples))
    below = [value for value, _ in examples if value < line]
    return (line + max(below)) / 2 if below else line


if __name__ == "__main__":
    print(learn([(10, False), (20, False), (40, True), (50, True)]))
