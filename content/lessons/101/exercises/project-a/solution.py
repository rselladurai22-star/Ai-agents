import re

from front_desk import FACTS, PRACTICE, RULES, UNSEEN, Writer


def words_of(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def numbers_in(text):
    return {float(n) for n in re.findall(r"\d+(?:\.\d+)?", text)}


def by_rule(message, rules=RULES):
    fitting = [rule for rule in rules if rule[0] <= words_of(message)]
    return max(fitting, key=lambda rule: len(rule[0]))[1] if fitting else None


def learn(examples):
    model, topics = {}, {topic for _, topic in examples}
    for text, topic in examples:
        for word in words_of(text):
            counts = model.setdefault(word, {})
            counts[topic] = counts.get(topic, 0) + 1
    # A word that every topic uses says nothing.
    return {word: counts for word, counts in model.items() if len(counts) < len(topics)}


def topic_of(message, model, minimum=0.6):
    votes = {}
    for word in words_of(message):
        counts = model.get(word, {})
        for topic, count in counts.items():
            votes[topic] = votes.get(topic, 0) + count / sum(counts.values())
    if not votes:
        return None
    best = max(votes, key=votes.get)
    return best if votes[best] / sum(votes.values()) >= minimum - 1e-9 else None


def draft(message, fact, write, tries=3):
    for _ in range(tries):
        text = write(message, fact)
        if numbers_in(text) <= numbers_in(fact):
            return text
    return fact


def handle(message, model, write, rules=RULES, facts=FACTS):
    fixed = by_rule(message, rules)
    if fixed is not None:
        return {"by": "rule", "topic": None, "answer": fixed}
    topic = topic_of(message, model)
    if topic is None or topic not in facts:
        return {"by": "person", "topic": topic, "answer": None}
    return {"by": "model", "topic": topic, "answer": draft(message, facts[topic], write)}


def score(examples, model, make_writer):
    right = 0
    for message, wanted in examples:
        got = handle(message, model, make_writer())
        right += (got["topic"] if got["by"] == "model" else got["by"]) == wanted
    return right / len(examples)


if __name__ == "__main__":
    model = learn(PRACTICE)
    for message, wanted in UNSEEN:
        print(message, "->", handle(message, model, Writer()), "| should be:", wanted)
    print("right:", score(UNSEEN, model, Writer))
