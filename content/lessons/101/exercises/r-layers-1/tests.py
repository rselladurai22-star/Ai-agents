import your_code as m


def test_one():
    """One neuron with 3 inputs has 3 weights and a bias"""
    got = m.count_numbers([3, 1])
    assert got == 4, f"Got: {got!r}"


def test_layer():
    """Each neuron of a layer has its own numbers"""
    got = m.count_numbers([3, 5])
    assert got == 20, f"Five neurons with 4 numbers each. Got: {got!r}"


def test_network():
    """The outputs of one layer are the inputs of the next"""
    got = m.count_numbers([9, 6, 1])
    assert got == 67, f"6 × (9 + 1) + 1 × (6 + 1). Got: {got!r}"


def test_large():
    """It works for a network that reads handwritten digits"""
    got = m.count_numbers([784, 128, 10])
    assert got == 101770, f"128 × 785 + 10 × 129. Got: {got!r}"


def test_none():
    """Without a layer there is nothing to count"""
    got = m.count_numbers([9])
    assert got == 0, f"Got: {got!r}"
