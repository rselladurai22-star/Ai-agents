import re


def unsupported(text, facts):
    known = {float(value) for value in facts.values() if isinstance(value, (int, float))}
    found = []
    for piece in re.findall(r"\d+(?:\.\d+)?", text):
        number = float(piece)
        if number not in known and number not in found:
            found.append(number)
    return found


if __name__ == "__main__":
    FACTS = {"name": "Alba tent", "people": 2, "weight in kg": 1.9, "price in euros": 189}
    TEXT = "The Alba tent sleeps 2, weighs just 1.9 kg and stands in 5 minutes. All for 189 euros, with a 10 year guarantee!"
    print(unsupported(TEXT, FACTS))
