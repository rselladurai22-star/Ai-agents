def cost(approach, items, mistake):
    return approach["fixed"] + items * approach["price"] + items * (1 - approach["right"]) * mistake


def cheapest(approaches, items, mistake):
    return min(approaches, key=lambda name: cost(approaches[name], items, mistake))


if __name__ == "__main__":
    WAYS = {"rules": {"right": 0.8, "price": 0, "fixed": 2}, "person": {"right": 0.98, "price": 0.6, "fixed": 0}}
    print(cheapest(WAYS, 100, 1))
