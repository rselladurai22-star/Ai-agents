from lines import HORIZONTAL, VERTICAL

COLUMNS = [[1, 0, 0] * 3, [0, 1, 0] * 3, [0, 0, 1] * 3]
ROWS = [[1, 1, 1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 1, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0, 1, 1, 1]]
LAYERS = [
    [(weights, -2) for weights in COLUMNS + ROWS],   # six detectors
    [([1, 1, 1, -1, -1, -1], 0)],                    # columns speak for vertical, rows against it
]


def weigh(inputs, weights, bias):
    return sum(value * weight for value, weight in zip(inputs, weights)) + bias


def score(picture, layers=LAYERS):
    """Above 0: vertical. Below 0: horizontal."""
    values = picture
    for number, neurons in enumerate(layers):
        values = [weigh(values, weights, bias) for weights, bias in neurons]
        # A detector that found nothing says nothing. The last layer may go below zero, because that is an answer too.
        if number < len(layers) - 1:
            values = [max(0, value) for value in values]
    return values[0]


if __name__ == "__main__":
    for name, pictures in (("vertical", VERTICAL), ("horizontal", HORIZONTAL)):
        print(name, [score(p) for p in pictures])
