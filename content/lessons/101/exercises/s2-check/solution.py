# Each example: some measurements of a parcel of peaches, and whether they were sold in time.
PEACHES = [
    ({"weight": 180, "days": 1, "sugar": 9}, False),
    ({"weight": 150, "days": 2, "sugar": 13}, True),
    ({"weight": 210, "days": 5, "sugar": 12}, True),
    ({"weight": 160, "days": 4, "sugar": 8}, False),
    ({"weight": 200, "days": 3, "sugar": 14}, True),
    ({"weight": 170, "days": 6, "sugar": 10}, False),
]


def mistakes(name, line, examples):
    return sum((values[name] >= line) != answer for values, answer in examples)


def learn_best(examples):
    best, fewest = None, None
    for name in examples[0][0]:
        for line in sorted(values[name] for values, _ in examples):
            wrong = mistakes(name, line, examples)
            if best is None or wrong < fewest:
                best, fewest = (name, line), wrong
    return best


if __name__ == "__main__":
    print(learn_best(PEACHES))
