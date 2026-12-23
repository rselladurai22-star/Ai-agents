from approaches import APPROACHES


def daily_cost(approach, items, mistake):
    # What this approach costs in a day: keeping it running, handling the items, and its mistakes.
    pass


def cheapest(approaches, items, mistake):
    # The name of the approach with the lowest cost.
    pass


if __name__ == "__main__":
    for items, mistake, what in ((1000, 0.05, "newsletter replies"), (100_000, 0.20, "product reviews"), (1000, 1, "customer questions"), (100, 50, "insurance claims")):
        costs = {name: round(daily_cost(a, items, mistake), 2) for name, a in APPROACHES.items()}
        print(f"{what}: {costs} -> {cheapest(APPROACHES, items, mistake)}")
