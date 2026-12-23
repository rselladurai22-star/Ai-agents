from mangoes import NEW, PRACTICE


def says_ripe(line, softness):
    # Ripe means: as soft as the line, or softer.
    pass


def mistakes(line, examples):
    # How many of the examples does this line get wrong?
    pass


def learn(examples):
    # Try the softness of each example as the line. Return the one with the fewest mistakes.
    pass


if __name__ == "__main__":
    line = learn(PRACTICE)
    print("The program found the line", line)
    for name, rule in (("our expert", 7), ("the program", line)):
        print(f"{name}: {mistakes(rule, PRACTICE)} of {len(PRACTICE)} old and {mistakes(rule, NEW)} of {len(NEW)} new mangoes wrong")
