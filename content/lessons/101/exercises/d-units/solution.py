# Learned from 400 letters and parcels in the test centre: from this weight in grams on, it needs the large belt.
LINE = 500
GRAMS = {"g": 1, "kg": 1000}


def grams(reading):
    """The model learned from grams, so it must be given grams."""
    if reading.get("unit") not in GRAMS:
        raise ValueError(f"Unknown unit: {reading.get('unit')!r}")
    return reading["value"] * GRAMS[reading["unit"]]


def belt(reading, line=LINE):
    return "large" if grams(reading) >= line else "small"


if __name__ == "__main__":
    for reading in ({"value": 20, "unit": "g"}, {"value": 900, "unit": "g"}, {"value": 0.9, "unit": "kg"}, {"value": 12, "unit": "kg"}):
        print(reading, "->", belt(reading))
