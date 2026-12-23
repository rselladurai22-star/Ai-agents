# Rules for a warehouse alarm, written by its engineers: from this temperature on, do this.
RULES = [(30, "open the windows"), (45, "call the technician"), (60, "leave the building")]


def advise(reading, rules=RULES):
    temperature = reading.get("temperature")
    if temperature is None:
        return "no reading: check the sensor"
    # Of all the rules that apply, the one with the highest limit is the most serious.
    applying = [rule for rule in rules if temperature >= rule[0]]
    return max(applying)[1] if applying else "all fine"


if __name__ == "__main__":
    for reading in ({"temperature": 21}, {"temperature": 47}, {"temperature": 72}, {"temperature": None}):
        print(reading, "->", advise(reading))
