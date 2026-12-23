"""Cooling units of lorries that carry medicine. noise is in decibels, and power in amperes."""

# From the maker's manual. Above one of these values, a cooling unit must stop at once.
LIMITS = {"noise": 95, "power": 40}

# Old readings, each with what happened in the week after: did it break down?
PRACTICE = [
    ({"noise": 61, "power": 18}, False),
    ({"noise": 74, "power": 19}, False),
    ({"noise": 66, "power": 21}, False),
    ({"noise": 79, "power": 20}, False),
    ({"noise": 70, "power": 22}, False),
    ({"noise": 63, "power": 23}, False),
    ({"noise": 77, "power": 24}, False),
    ({"noise": 68, "power": 25}, False),
    ({"noise": 72, "power": 28}, True),
    ({"noise": 65, "power": 30}, True),
    ({"noise": 78, "power": 31}, True),
    ({"noise": 69, "power": 34}, True),
    ({"noise": 75, "power": 26}, False),
    ({"noise": 71, "power": 36}, True),
]

UNSEEN = [
    ({"noise": 64, "power": 20}, False),
    ({"noise": 76, "power": 22}, False),
    ({"noise": 69, "power": 24}, False),
    ({"noise": 67, "power": 33}, True),
    ({"noise": 73, "power": 35}, True),
    ({"noise": 70, "power": 28.5}, True),
    ({"noise": 74, "power": 43}, True),
    ({"noise": 97, "power": 21}, True),
    ({"noise": 66, "power": None}, False),
    ({"noise": 78, "power": 19}, False),
]
