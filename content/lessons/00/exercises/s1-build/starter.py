from deliveries import PAST


def guess(w, km):
    """The model: one number, w, the minutes for each kilometre."""
    ...


def average_miss(w, data):
    """How far off the guesses are, on average. 0 is perfect."""
    ...


def train(data, steps=50, rate=0.05):
    """Start with a bad number and improve it a little at a time."""
    w = 0
    for _ in range(steps):
        # nudge: the average of (minutes - guess) * km over all the data
        # then move w by rate * nudge
        ...
    return w


if __name__ == "__main__":
    for steps in (0, 1, 5, 50):
        w = train(PAST, steps)
        print(f"after {steps} steps: {w:.2f} minutes for each km, missing by {average_miss(w, PAST):.1f}")
