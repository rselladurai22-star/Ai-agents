import math

# (sweetness, crunch) of a fruit or vegetable, each from 0 to 10
FOOD = [((8, 5), "fruit"), ((7, 3), "fruit"), ((9, 1), "fruit"), ((6, 8), "fruit"), ((2, 9), "vegetable"), ((1, 6), "vegetable"), ((3, 8), "vegetable")]


def nearest(examples, new, how_many=3):
    closest = sorted(examples, key=lambda example: math.dist(example[0], new))[:how_many]
    labels = [label for _, label in closest]
    # For a tie, max keeps the label that comes first, which belongs to the closest example.
    return max(labels, key=labels.count) if labels else None


if __name__ == "__main__":
    for food in ((7, 6), (2, 7), (5, 9)):
        print(food, nearest(FOOD, food))
