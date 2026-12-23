# Learned from 400 letters and parcels in the test centre: from this weight in grams on, it needs the large belt.
LINE = 500


def belt(reading, line=LINE):
    return "large" if reading["value"] >= line else "small"


if __name__ == "__main__":
    for reading in ({"value": 20, "unit": "g"}, {"value": 900, "unit": "g"}, {"value": 0.9, "unit": "kg"}, {"value": 12, "unit": "kg"}):
        print(reading, "->", belt(reading))
