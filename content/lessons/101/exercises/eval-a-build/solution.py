# (charge in percent, keep?)
EXAMPLES = [(35, False), (82, True), (48, False), (66, True), (60, True), (55, False), (58, True), (61, False), (90, True), (20, False)]


def mistakes(line, examples):
    return sum((charge >= line) != answer for charge, answer in examples)


def learn(examples):
    return min((charge for charge, _ in examples), key=lambda line: mistakes(line, examples))


def decide(line, margin, charge):
    if abs(charge - line) < margin - 1e-9:
        return "person"
    return "keep" if charge >= line else "recycle"


def report(line, margin, examples):
    got = [(decide(line, margin, charge), "keep" if answer else "recycle") for charge, answer in examples]
    alone = [(said, truth) for said, truth in got if said != "person"]
    return {
        "right": sum(said == truth for said, truth in alone) / len(alone) if alone else None,
        "asked": (len(got) - len(alone)) / len(got),
    }


if __name__ == "__main__":
    line = learn(EXAMPLES)
    print(line, report(line, 5, EXAMPLES))
