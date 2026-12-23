"""Four ways to sort the messages of a shop. The numbers are made up, to practise the calculation.
right: share of messages sorted correctly. price: euros for each message. fixed: euros a day to keep it running."""

APPROACHES = {
    "rules": {"right": 0.80, "price": 0, "fixed": 2},
    "trained model": {"right": 0.92, "price": 0.0002, "fixed": 30},
    "language model": {"right": 0.95, "price": 0.01, "fixed": 10},
    "person": {"right": 0.98, "price": 0.60, "fixed": 0},
}
