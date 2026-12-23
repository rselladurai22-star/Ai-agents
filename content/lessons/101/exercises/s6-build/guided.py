from approaches import APPROACHES


def daily_cost(approach, items, mistake):
    handling = items * ___
    wrong = items * ___
    return approach["fixed"] + handling + ___


def cheapest(approaches, items, mistake):
    return min(approaches, key=lambda name: ___)


if __name__ == "__main__":
    for items, mistake, what in ((1000, 0.05, "newsletter replies"), (100_000, 0.20, "product reviews"), (1000, 1, "customer questions"), (100, 50, "insurance claims")):
        costs = {name: round(daily_cost(a, items, mistake), 2) for name, a in APPROACHES.items()}
        print(f"{what}: {costs} -> {cheapest(APPROACHES, items, mistake)}")
