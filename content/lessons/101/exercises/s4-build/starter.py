import random

from strokes import EXAMPLES, show

START = "start"


def learn(pictures):
    # For each row number and the row above it: a list of the rows that came there.
    # Above the first row stands START.
    # {(0, "start"): ["#....", ...], (1, "#...."): [".#..."], ...}
    pass


def draw(model, choose=random.choice, height=5):
    # Draw from top to bottom. choose(options) picks one of the rows that came after the row above.
    # Return a tuple of rows, like the examples.
    pass


def is_new(picture, examples):
    pass


if __name__ == "__main__":
    model = learn(EXAMPLES)
    drawn = [draw(model) for _ in range(1000)]
    print("different pictures:", len(set(drawn)))
    print("of these, new:", sum(is_new(p, EXAMPLES) for p in set(drawn)))
    new = [p for p in drawn if is_new(p, EXAMPLES)]
    print("a new one:")
    print(show(new[0]) if new else "none")
