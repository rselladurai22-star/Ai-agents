def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

import your_code as m
from lines import BY_HAND, HORIZONTAL, VERTICAL, train


def test_neuron():
    """A neuron multiplies, adds up and adds its bias"""
    got = m.neuron([1, 2, 3], [2, 0, 1], 4)
    assert got == 9, f"1 × 2 + 2 × 0 + 3 × 1 + 4 is 9. Got: {got!r}"


def test_zero():
    """A result below zero becomes zero"""
    got = m.neuron([1, 1], [1, 1], -5)
    assert got == 0, f"1 + 1 - 5 is -3, and the neuron then stays silent. Got: {got!r}"


def test_layer():
    """Each neuron of a layer looks at the same inputs"""
    got = m.layer([2, 3], [([1, 0], 0), ([0, 1], 0), ([1, 1], -4)])
    assert list(got or []) == [2, 3, 1], f"Got: {got!r}"


def test_network():
    """Each layer works with what the layer before it reports"""
    got = m.network([1, 2], [[([1, 1], 0), ([-1, 1], 0)], [([10, 1], 0)]])
    assert list(got or []) == [31], f"The first layer gives [3, 1]. The second makes 3 × 10 + 1 × 1. Got: {got!r}"


def test_by_hand():
    """The network made by hand tells vertical from horizontal lines"""
    got = [m.network(p, BY_HAND)[0] for p in VERTICAL + HORIZONTAL]
    assert got == [1, 1, 1, 0, 0, 0], f"Three vertical pictures, then three horizontal ones. Got: {got}"


def test_learned():
    """So does the network that found its own weights"""
    layers = train()
    got = [m.network(p, layers)[0] for p in VERTICAL + HORIZONTAL]
    assert all(near(a, b, 0.05) for a, b in zip(got, [1, 1, 1, 0, 0, 0])), f"Got: {got}"
