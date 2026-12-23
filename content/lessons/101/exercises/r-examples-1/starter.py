def compare(learn, practice, unseen):
    # learn(examples) returns a model: a function from an input to an answer.
    pass


if __name__ == "__main__":
    # A "model" that only remembers
    def remember(examples):
        known = dict(examples)
        return lambda x: known.get(x, "no")

    print(compare(remember, [(1, "yes"), (2, "no"), (3, "yes"), (4, "yes")], [(5, "yes"), (6, "yes"), (7, "no")]))
