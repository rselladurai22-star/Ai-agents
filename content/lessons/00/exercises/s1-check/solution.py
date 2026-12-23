from deliveries import TOWN


def train(data, steps=2000, rate=0.02):
    """Learn two numbers: w, minutes for each km, and b, minutes to load the bike."""
    w = b = 0
    for _ in range(steps):
        misses = [(km, minutes - (w * km + b)) for km, minutes in data]
        w = w + rate * sum(miss * km for km, miss in misses) / len(data)
        b = b + rate * sum(miss for km, miss in misses) / len(data)
    return w, b


if __name__ == "__main__":
    w, b = train(TOWN)
    print(f"{w:.2f} minutes for each km, plus {b:.2f} to load the bike")
