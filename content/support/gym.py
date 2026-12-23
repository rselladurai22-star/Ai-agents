"""A made-up gym: the rules of its greeter, and questions that members really might ask."""

# Each rule: some words, and an answer. The first rule with one of its words in the message wins.
RULES = [
    (["open", "close", "hours"], "We are open from 6 to 22 every day."),
    (["price", "cost", "much"], "A month costs 35 euros."),
    (["cancel"], "You can cancel your membership on the Account page."),
    (["hi", "hello"], "Hello! How can I help?"),
]
DEFAULT = "Sorry, I didn't understand. A person will answer you soon."

# Each question, and the number of the rule that should answer it. None means that a person should.
QUESTIONS = [
    ("When do you open?", 0),
    ("How much is it?", 1),
    ("What does a month cost?", 1),
    ("I want to cancel", 2),
    ("hello", 3),
    ("Are you there on Sundays?", 0),
    ("Is it expensive?", 1),
    ("I don't want to cancel, just to pause", None),
    ("How do I leave the gym for good?", 2),
    ("Is the pool warm?", None),
]
