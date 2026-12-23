from lines import BY_HAND, HORIZONTAL, VERTICAL, show, train


def neuron(inputs, weights, bias):
    # Multiply each input by its weight, add everything up, add the bias. Below zero counts as zero.
    pass


def layer(inputs, neurons):
    # A layer is a list of (weights, bias). Each neuron looks at the same inputs.
    pass


def network(inputs, layers):
    # The outputs of one layer are the inputs of the next.
    pass


if __name__ == "__main__":
    learned = train()  # finds its own weights from the six pictures
    for name, pictures in (("vertical", VERTICAL), ("horizontal", HORIZONTAL)):
        for picture in pictures:
            print(show(picture))
            print(name, "| by hand:", network(picture, BY_HAND), "| learned:", [round(x, 2) for x in network(picture, learned)], "\n")
