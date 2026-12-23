from deliveries import PAST


def guess(w, km):
    """The model: one number, w, the minutes for each kilometre."""
    return w * km


def average_miss(w, data):
    """How far off the guesses are, on average. 0 is perfect."""
    return sum(abs(minutes - guess(w, km)) for km, minutes in data) / len(data)


def train(data, steps=50, rate=0.05):
    """Start with a bad number and improve it a little at a time."""
    w = 0
    for _ in range(steps):
        nudge = sum((minutes - guess(w, km)) * km for km, minutes in data) / len(data)
        w = w + rate * nudge
    return w


if __name__ == "__main__":
    for steps in (0, 1, 5, 50):
        w = train(PAST, steps)
        print(f"after {steps} steps: {w:.2f} minutes for each km, missing by {average_miss(w, PAST):.1f}")
