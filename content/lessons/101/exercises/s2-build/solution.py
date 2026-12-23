from mangoes import NEW, PRACTICE


def says_ripe(line, softness):
    return softness >= line


def mistakes(line, examples):
    wrong = 0
    for softness, ripe in examples:
        if says_ripe(line, softness) != ripe:
            wrong += 1
    return wrong


def learn(examples):
    best = None
    for line, _ in examples:
        if best is None or mistakes(line, examples) < mistakes(best, examples):
            best = line
    return best


if __name__ == "__main__":
    line = learn(PRACTICE)
    print("The program found the line", line)
    for name, rule in (("our expert", 7), ("the program", line)):
        print(f"{name}: {mistakes(rule, PRACTICE)} of {len(PRACTICE)} old and {mistakes(rule, NEW)} of {len(NEW)} new mangoes wrong")
