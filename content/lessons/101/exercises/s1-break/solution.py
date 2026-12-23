# Every word of a rule must be in the message.
RULES = [
    ({"cancel"}, "You can cancel your membership on the Account page."),
    ({"open"}, "We are open from 6 to 22 every day."),
    ({"open", "pool"}, "The pool is open from 8 to 20."),
    ({"cancel", "class"}, "You can cancel a class in the app until 2 hours before it starts."),
]


def words_of(text):
    return set(text.lower().replace("?", " ").replace(".", " ").replace(",", " ").split())


def reply(message, rules=RULES):
    words = words_of(message)
    fitting = [rule for rule in rules if rule[0] <= words]
    if not fitting:
        return None
    # The rule that asks for the most words is the most exact one. For equal ones, max keeps the first.
    return max(fitting, key=lambda rule: len(rule[0]))[1]


if __name__ == "__main__":
    for question in ("How do I cancel my class?", "When is the pool open?", "I want to cancel"):
        print(f"{question!r}: {reply(question)}")
