"""A made-up hotel: facts, old messages, and a simulated writer that sometimes invents a number."""

FACTS = {"breakfast": "Breakfast is from 7 to 10.", "parking": "Parking costs 12 euros a night.", "pool": "The pool is open from 8 to 20."}

# Answers that never change. Each rule: words that must all be there, and the answer.
RULES = [
    ({"wifi"}, "The wifi password is on your room card."),
    ({"check", "out"}, "Check-out is until 11."),
    ({"late", "check", "out"}, "Late check-out until 14 costs 20 euros. Please ask at the desk."),
]

# Old messages, each with the topic that a person gave it.
PRACTICE = [
    ("When can I eat breakfast", "breakfast"),
    ("Is breakfast included and when does it start", "breakfast"),
    ("Can the kids eat in the morning", "breakfast"),
    ("I need my breakfast early", "breakfast"),
    ("Where can I park my car", "parking"),
    ("How much is parking for one night", "parking"),
    ("Is there a garage for the car", "parking"),
    ("When can the kids swim", "pool"),
    ("I forgot my towel at the pool", "pool"),
    ("Is the pool heated", "pool"),
    ("How long is the pool open", "pool"),
]

# New messages, with the topic, or with "rule" for a fixed answer and "person" when neither can help.
UNSEEN = [
    ("What is the wifi password?", "rule"),
    ("Is late check out possible?", "rule"),
    ("When does breakfast start?", "breakfast"),
    ("Do you have a garage?", "parking"),
    ("Can we swim tonight?", "pool"),
    ("My room is too cold", "person"),
    ("I lost my passport", "person"),
]


class Writer:
    """Stands in for a language model. Its first `wrong` drafts hold a number that isn't in the facts."""

    def __init__(self, wrong=1):
        self.wrong, self.calls = wrong, 0

    def __call__(self, message, fact):
        self.calls += 1
        extra = " Members of our club pay only 5 euros." if self.calls <= self.wrong else " Have a lovely stay!"
        return f"Thank you for asking. {fact}{extra}"
