from trucks import LIMITS, PRACTICE, UNSEEN

PRICES = {"breakdown": 2500, "repair": 300, "person": 25}  # euros

# Read the requirements, decide on a structure, and write learn, decide, report, cost and best_margin.


if __name__ == "__main__":
    model = learn(PRACTICE)
    print("learned:", model)
    for reading, broke in UNSEEN:
        print(reading, "->", decide(model, reading), "| broke down:", broke)
    print(report(model, UNSEEN))
    for margin in (0, 1, 4):
        print("margin", margin, "costs", cost(model, UNSEEN, margin), "euros")
