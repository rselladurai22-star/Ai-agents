import random

from strokes import EXAMPLES, show


def learn(pictures):
    """For everything drawn so far: which rows came next?"""
    model = {}
    for picture in pictures:
        for number, row in enumerate(picture):
            so_far = picture[:number]
            model.setdefault(so_far, []).append(row)
    return model


def draw(model, choose=random.choice, height=5):
    picture = ()
    for number in range(height):
        picture += (choose(model[picture]),)
    return picture


if __name__ == "__main__":
    model = learn(EXAMPLES)
    drawn = {draw(model) for _ in range(1000)}
    print(len(drawn), "different pictures,", len(drawn - set(EXAMPLES)), "of them new")
    for picture in drawn - set(EXAMPLES):
        print(show(picture), "\n")
