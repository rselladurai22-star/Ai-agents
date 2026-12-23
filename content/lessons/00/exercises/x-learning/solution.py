def train(data, rate=0.05, most=1000):
    """Learn the minutes for each km, and stop when the steps get tiny."""
    w = 0
    for step in range(most):
        nudge = sum((minutes - w * km) * km for km, minutes in data) / len(data)
        w = w + rate * nudge
        if abs(rate * nudge) < 0.0001:
            return w, step + 1
    return w, most


if __name__ == "__main__":
    print(train([(1, 5), (2, 8), (3, 13), (4, 16)]))
