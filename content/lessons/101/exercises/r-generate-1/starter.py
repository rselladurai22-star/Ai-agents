def check_ideas(ideas, known):
    # {"new": ..., "different": ...}, both as shares of all the ideas.
    pass


if __name__ == "__main__":
    KNOWN = ["Blue Moon", "Red Fox"]
    print(check_ideas(["Red Moon", "blue  moon", "Red Moon", "Blue Fox"], KNOWN))
