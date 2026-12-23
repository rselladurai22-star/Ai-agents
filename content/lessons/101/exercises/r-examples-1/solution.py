def share(model, examples):
    return sum(model(x) == answer for x, answer in examples) / len(examples)


def compare(learn, practice, unseen):
    model = learn(practice)
    answers = [answer for _, answer in practice]
    usual = max(answers, key=answers.count)
    return {
        "practice": share(model, practice),
        "unseen": share(model, unseen),
        "baseline": share(lambda x: usual, unseen),
    }


if __name__ == "__main__":
    # A "model" that only remembers
    def remember(examples):
        known = dict(examples)
        return lambda x: known.get(x, "no")

    print(compare(remember, [(1, "yes"), (2, "no"), (3, "yes"), (4, "yes")], [(5, "yes"), (6, "yes"), (7, "no")]))
