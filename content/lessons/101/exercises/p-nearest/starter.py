import math

# (sweetness, crunch) of a fruit or vegetable, each from 0 to 10
FOOD = [((8, 5), "fruit"), ((7, 3), "fruit"), ((9, 1), "fruit"), ((6, 8), "fruit"), ((2, 9), "vegetable"), ((1, 6), "vegetable"), ((3, 8), "vegetable")]


def nearest(examples, new, how_many=3):
    # The most common label among the how_many closest examples.
    pass


if __name__ == "__main__":
    for food in ((7, 6), (2, 7), (5, 9)):
        print(food, nearest(FOOD, food))
