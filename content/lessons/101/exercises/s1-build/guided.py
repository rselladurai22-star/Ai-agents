import re

from gym import DEFAULT, QUESTIONS, RULES


def words_of(text):
    # Small letters, and no signs.
    return re.findall(r"[a-z']+", ___)


def reply(message, rules=RULES, default=DEFAULT):
    words = words_of(message)
    for keywords, answer in rules:
        if any(___):
            return answer
    return ___


def score(questions, rules=RULES, default=DEFAULT):
    right = 0
    for question, number in questions:
        wanted = default if number is None else rules[number][1]
        right += ___
    return right / len(questions)


if __name__ == "__main__":
    for question, _ in QUESTIONS:
        print(f"{question!r}: {reply(question)}")
    print("right:", score(QUESTIONS))
