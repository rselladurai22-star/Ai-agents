from collections import Counter


def agree(answers):
    """What did it say most, and how often?"""
    found = Counter(a.strip().lower() for a in answers).most_common(2)
    if not found:
        return None, 0
    share = found[0][1] / len(answers)
    tied = len(found) > 1 and found[0][1] == found[1][1]
    return (None if tied else found[0][0]), share


if __name__ == "__main__":
    print(agree(["42", "42 ", "41", "42"]))
    print(agree(["Yes", "no"]))
