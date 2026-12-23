import re

from gym import DEFAULT, QUESTIONS, RULES


def words_of(text):
    # Small letters, and no signs.
    return re.findall(r"[a-z']+", text.lower())


def reply(message, rules=RULES, default=DEFAULT):
    words = words_of(message)
    for keywords, answer in rules:
        if any(word in words for word in keywords):
            return answer
    return default


def score(questions, rules=RULES, default=DEFAULT):
    right = 0
    for question, number in questions:
        wanted = default if number is None else rules[number][1]
        right += reply(question, rules, default) == wanted
    return right / len(questions)


if __name__ == "__main__":
    for question, _ in QUESTIONS:
        print(f"{question!r}: {reply(question)}")
    print("right:", score(QUESTIONS))
