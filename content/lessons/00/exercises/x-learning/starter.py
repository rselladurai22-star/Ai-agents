def train(data, rate=0.05, most=1000):
    """Learn the minutes for each km. This works."""
    w = 0
    for step in range(most):
        nudge = sum((minutes - w * km) * km for km, minutes in data) / len(data)
        w = w + rate * nudge
    return w


if __name__ == "__main__":
    print(train([(1, 5), (2, 8), (3, 13), (4, 16)]))
