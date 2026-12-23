import random

from strokes import EXAMPLES, show


def situation(so_far):
    """What the model looks at: how far down it is, and the row above."""
    return len(so_far), so_far[-1:]


def learn(pictures):
    """For each situation: which rows came next?"""
    model = {}
    for picture in pictures:
        for number, row in enumerate(picture):
            model.setdefault(situation(picture[:number]), []).append(row)
    return model


def draw(model, choose=random.choice, height=5):
    picture = ()
    for number in range(height):
        picture += (choose(model[situation(picture)]),)
    return picture


if __name__ == "__main__":
    model = learn(EXAMPLES)
    drawn = {draw(model) for _ in range(1000)}
    print(len(drawn), "different pictures,", len(drawn - set(EXAMPLES)), "of them new")
    for picture in drawn - set(EXAMPLES):
        print(show(picture), "\n")
