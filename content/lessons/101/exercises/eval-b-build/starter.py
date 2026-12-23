# (cloudiness in units, safe?)
EXAMPLES = [(65, False), (18, True), (52, False), (34, True), (41, True), (45, False), (42, True), (39, False), (10, True), (80, False)]


def learn(examples):
    # The cloudiness from the examples that makes the best line. Safe means at the line or below it.
    pass


def decide(line, margin, cloudiness):
    # "safe", "unsafe", or "person" when it is closer to the line than margin.
    pass


def report(line, margin, examples):
    # {"right": ..., "asked": ...}
    pass


if __name__ == "__main__":
    line = learn(EXAMPLES)
    print(line, report(line, 5, EXAMPLES))
