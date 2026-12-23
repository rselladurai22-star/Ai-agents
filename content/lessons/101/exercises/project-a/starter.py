import re

from front_desk import FACTS, PRACTICE, RULES, UNSEEN, Writer


def words_of(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def numbers_in(text):
    return {float(n) for n in re.findall(r"\d+(?:\.\d+)?", text)}


# TODO 1: rules. Section 1.
def by_rule(message, rules=RULES):
    # The answer of the rule with the most words among those that fit, or None.
    pass


# TODO 2: machine learning. Section 2.
def learn(examples):
    # For each word, count how many examples of each topic hold it. Then drop the words that occur with every topic.
    # {"car": {"parking": 2}, "kids": {"breakfast": 1, "pool": 1}, ...}
    pass


def topic_of(message, model, minimum=0.6):
    # Each known word shares out one vote among its topics. Return the topic with the largest share of all the votes,
    # or None when no word is known or the share is below minimum.
    pass


# TODO 3: generative AI. Section 4.
def draft(message, fact, write, tries=3):
    # Ask write(message, fact) for a text, up to `tries` times. Return the first text whose numbers are all in the fact.
    # If none is good, return the fact itself.
    pass


# TODO 4: the right order. Section 6.
def handle(message, model, write, rules=RULES, facts=FACTS):
    # {"by": "rule" or "model" or "person", "topic": the topic or None, "answer": the text or None}
    pass


def score(examples, model, make_writer):
    # The share of messages that are handled as they should be: "rule", "person", or the name of the topic.
    pass


if __name__ == "__main__":
    model = learn(PRACTICE)
    for message, wanted in UNSEEN:
        print(message, "->", handle(message, model, Writer()), "| should be:", wanted)
    print("right:", score(UNSEEN, model, Writer))
