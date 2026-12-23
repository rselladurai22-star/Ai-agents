def count_numbers(sizes):
    # Each neuron has a weight for each of its inputs, and one bias.
    return sum((inputs + 1) * neurons for inputs, neurons in zip(sizes, sizes[1:]))


if __name__ == "__main__":
    print(count_numbers([9, 6, 1]))
    print(count_numbers([784, 128, 10]))
