def neuron(inputs, weights, bias):
    return max(0, sum(value * weight for value, weight in zip(inputs, weights)) + bias)


# Three detectors, one for each column of a picture with 3 by 3 cells
COLUMNS = {
    "left": ([1, 0, 0, 1, 0, 0, 1, 0, 0], -2),
    "middle": ([0, 1, 0, 0, 1, 0, 0, 1, 0], -2),
    "right": ([0, 0, 1, 0, 0, 1, 0, 0, 1], -2),
}


def has_line(picture, detectors=COLUMNS):
    return [name for name, (weights, bias) in detectors.items() if neuron(picture, weights, bias) > 0]


if __name__ == "__main__":
    print(has_line([0, 1, 0, 0, 1, 0, 0, 1, 0]))
    print(has_line([1, 0, 1, 1, 0, 1, 1, 0, 1]))
