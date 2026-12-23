import re

from gym import DEFAULT, QUESTIONS, RULES


def words_of(text):
    # "When do you open?" -> ["when", "do", "you", "open"]
    pass


def reply(message, rules=RULES, default=DEFAULT):
    # The answer of the first rule that has one of its words in the message.
    # If no rule fits: the default.
    pass


def score(questions, rules=RULES, default=DEFAULT):
    # The share of questions that get the answer they should get.
    pass


if __name__ == "__main__":
    for question, _ in QUESTIONS:
        print(f"{question!r}: {reply(question)}")
    print("right:", score(QUESTIONS))
