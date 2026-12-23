from deliveries import TOWN


def train(data, steps=2000, rate=0.02):
    """Learn two numbers: w, minutes for each km, and b, minutes to load the bike.

    The guess is w * km + b. Start both at 0. Return (w, b).
    """
    ...


if __name__ == "__main__":
    w, b = train(TOWN)
    print(f"{w:.2f} minutes for each km, plus {b:.2f} to load the bike")
