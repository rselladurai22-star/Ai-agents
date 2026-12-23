def beats_average(practice, unseen, guess):
    """Is a model better than always saying the average?

    practice and unseen are lists of (temperature, loaves sold). guess(temperature) is the model.
    Return (model_miss, average_miss): the average miss of each on the unseen days.
    """
    ...


if __name__ == "__main__":
    print(beats_average([(10, 50), (20, 30)], [(15, 42), (30, 12)], lambda t: 70 - 2 * t))
