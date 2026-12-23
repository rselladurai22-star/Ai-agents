import math

from pumps import LIMITS, PRACTICE, UNSEEN

PRICES = {"breakdown": 900, "repair": 150, "person": 20}  # euros


def known(value):
    """A real number. Some sensors send nan, which means "not a number"."""
    return isinstance(value, (int, float)) and not math.isnan(value)


def learn(history):
    """The measurement and the line with the fewest mistakes."""
    history = [(reading, broke) for reading, broke in history if all(known(reading.get(name)) for name in LIMITS)]
    best = None
    for name in LIMITS:
        for line in sorted(reading[name] for reading, _ in history):
            wrong = sum((reading[name] >= line) != broke for reading, broke in history)
            if best is None or wrong < best[0]:
                best = (wrong, name, line)
    return {"name": best[1], "line": best[2]}


def decide(model, reading, margin=0.5, limits=LIMITS):
    # 1. The safety limits come first, whatever the model thinks and whatever else is missing.
    for name, limit in limits.items():
        value = reading.get(name)
        if known(value) and value > limit:
            return {"action": "stop", "by": "rule", "why": f"{name} is {value}, and the limit is {limit}"}
    # 2. Without all the values, nobody should guess.
    for name in limits:
        if not known(reading.get(name)):
            return {"action": "ask", "by": "person", "why": f"no value for {name}"}
    # 3. The model, unless it is a close call.
    name, line = model["name"], model["line"]
    value = reading[name]
    if abs(value - line) < margin - 1e-9:
        return {"action": "ask", "by": "person", "why": f"{name} is {value}, close to the line at {line}"}
    return {"action": "repair" if value >= line else "run", "by": "model", "why": f"{name} is {value}, and the line is {line}"}


def report(model, readings, margin=0.5, limits=LIMITS):
    got = [(decide(model, reading, margin, limits)["action"], broke) for reading, broke in readings]
    broken = [action for action, broke in got if broke]
    return {
        "found": sum(action != "run" for action in broken) / len(broken) if broken else None,
        "false_alarms": sum(action in ("stop", "repair") and not broke for action, broke in got),
        "asked": sum(action == "ask" for action, _ in got) / len(got),
        "baseline": sum(not broke for _, broke in got) / len(got),
    }


def cost(model, readings, margin=0.5, limits=LIMITS, prices=PRICES):
    total = 0
    for reading, broke in readings:
        action = decide(model, reading, margin, limits)["action"]
        if action == "ask":
            # The person finds out the truth, so a machine that would break down is repaired in time.
            total += prices["person"] + (prices["repair"] if broke else 0)
        elif action in ("stop", "repair"):
            total += prices["repair"]
        elif broke:
            total += prices["breakdown"]
    return total


def best_margin(model, readings, margins, limits=LIMITS, prices=PRICES):
    return min(sorted(margins), key=lambda margin: cost(model, readings, margin, limits, prices))


if __name__ == "__main__":
    model = learn(PRACTICE)
    print("learned:", model)
    for reading, broke in UNSEEN:
        print(reading, "->", decide(model, reading), "| broke down:", broke)
    print(report(model, UNSEEN))
    for margin in (0, 0.5, 2.0):
        print("margin", margin, "costs", cost(model, UNSEEN, margin), "euros")
