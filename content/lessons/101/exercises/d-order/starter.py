# Rules for a warehouse alarm, written by its engineers: from this temperature on, do this.
RULES = [(30, "open the windows"), (45, "call the technician"), (60, "leave the building")]


def advise(reading, rules=RULES):
    temperature = reading.get("temperature") or 0
    for limit, action in rules:
        if temperature >= limit:
            return action
    return "all fine"


if __name__ == "__main__":
    for reading in ({"temperature": 21}, {"temperature": 47}, {"temperature": 72}, {"temperature": None}):
        print(reading, "->", advise(reading))
