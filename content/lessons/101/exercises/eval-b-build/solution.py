# (cloudiness in units, safe?)
EXAMPLES = [(65, False), (18, True), (52, False), (34, True), (41, True), (45, False), (42, True), (39, False), (10, True), (80, False)]


def mistakes(line, examples):
    return sum((cloudiness <= line) != answer for cloudiness, answer in examples)


def learn(examples):
    return min((cloudiness for cloudiness, _ in examples), key=lambda line: mistakes(line, examples))


def decide(line, margin, cloudiness):
    if abs(cloudiness - line) < margin - 1e-9:
        return "person"
    return "safe" if cloudiness <= line else "unsafe"


def report(line, margin, examples):
    got = [(decide(line, margin, cloudiness), "safe" if answer else "unsafe") for cloudiness, answer in examples]
    alone = [(said, truth) for said, truth in got if said != "person"]
    return {
        "right": sum(said == truth for said, truth in alone) / len(alone) if alone else None,
        "asked": (len(got) - len(alone)) / len(got),
    }


if __name__ == "__main__":
    line = learn(EXAMPLES)
    print(line, report(line, 5, EXAMPLES))
