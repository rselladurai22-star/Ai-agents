def beats_average(practice, unseen, guess):
    """Is a model better than always saying the average?"""
    average = sum(sold for _, sold in practice) / len(practice)

    def miss(model):
        return sum(abs(sold - model(t)) for t, sold in unseen) / len(unseen)

    return miss(guess), miss(lambda t: average)


if __name__ == "__main__":
    print(beats_average([(10, 50), (20, 30)], [(15, 42), (30, 12)], lambda t: 70 - 2 * t))
