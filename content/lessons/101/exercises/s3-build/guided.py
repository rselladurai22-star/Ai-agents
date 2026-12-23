from lines import BY_HAND, HORIZONTAL, VERTICAL, show, train


def neuron(inputs, weights, bias):
    total = sum(___ for value, weight in zip(inputs, weights)) + ___
    return max(___)


def layer(inputs, neurons):
    return [neuron(inputs, weights, bias) for weights, bias in neurons]


def network(inputs, layers):
    for neurons in layers:
        inputs = ___
    return inputs


if __name__ == "__main__":
    learned = train()  # finds its own weights from the six pictures
    for name, pictures in (("vertical", VERTICAL), ("horizontal", HORIZONTAL)):
        for picture in pictures:
            print(show(picture))
            print(name, "| by hand:", network(picture, BY_HAND), "| learned:", [round(x, 2) for x in network(picture, learned)], "\n")
