# (charge in percent, keep?)
EXAMPLES = [(35, False), (82, True), (48, False), (66, True), (60, True), (55, False), (58, True), (61, False), (90, True), (20, False)]


def learn(examples):
    # The charge from the examples that makes the best line. Keep means at the line or above it.
    pass


def decide(line, margin, charge):
    # "keep", "recycle", or "person" when it is closer to the line than margin.
    pass


def report(line, margin, examples):
    # {"right": ..., "asked": ...}
    pass


if __name__ == "__main__":
    line = learn(EXAMPLES)
    print(line, report(line, 5, EXAMPLES))
