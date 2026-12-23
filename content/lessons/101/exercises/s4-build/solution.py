import random

from strokes import EXAMPLES, show

START = "start"


def learn(pictures):
    model = {}
    for picture in pictures:
        above = START
        for number, row in enumerate(picture):
            model.setdefault((number, above), []).append(row)
            above = row
    return model


def draw(model, choose=random.choice, height=5):
    picture, above = [], START
    for number in range(height):
        row = choose(model[(number, above)])
        picture.append(row)
        above = row
    return tuple(picture)


def is_new(picture, examples):
    return picture not in examples


if __name__ == "__main__":
    model = learn(EXAMPLES)
    drawn = [draw(model) for _ in range(1000)]
    print("different pictures:", len(set(drawn)))
    print("of these, new:", sum(is_new(p, EXAMPLES) for p in set(drawn)))
    new = [p for p in drawn if is_new(p, EXAMPLES)]
    print("a new one:")
    print(show(new[0]) if new else "none")
