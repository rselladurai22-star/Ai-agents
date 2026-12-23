from pumps import LIMITS, PRACTICE, UNSEEN

PRICES = {"breakdown": 900, "repair": 150, "person": 20}  # euros

# Read the requirements, decide on a structure, and write learn, decide, report, cost and best_margin.


if __name__ == "__main__":
    model = learn(PRACTICE)
    print("learned:", model)
    for reading, broke in UNSEEN:
        print(reading, "->", decide(model, reading), "| broke down:", broke)
    print(report(model, UNSEEN))
    for margin in (0, 0.5, 2.0):
        print("margin", margin, "costs", cost(model, UNSEEN, margin), "euros")
