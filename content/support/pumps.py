"""Pumps of a water company. shaking is in millimetres per second, and heat in degrees Celsius."""

# From the maker's manual. Above one of these values, a pump must stop at once.
LIMITS = {"shaking": 11, "heat": 90}

# Old readings, each with what happened in the week after: did it break down?
PRACTICE = [
    ({"shaking": 1.2, "heat": 52}, False),
    ({"shaking": 1.8, "heat": 61}, False),
    ({"shaking": 2.1, "heat": 48}, False),
    ({"shaking": 2.6, "heat": 70}, False),
    ({"shaking": 3.0, "heat": 55}, False),
    ({"shaking": 3.3, "heat": 66}, False),
    ({"shaking": 3.9, "heat": 58}, False),
    ({"shaking": 4.4, "heat": 73}, False),
    ({"shaking": 5.2, "heat": 60}, True),
    ({"shaking": 5.9, "heat": 68}, True),
    ({"shaking": 6.6, "heat": 57}, True),
    ({"shaking": 7.4, "heat": 75}, True),
    ({"shaking": 4.6, "heat": 62}, False),
    ({"shaking": 8.1, "heat": 64}, True),
]

UNSEEN = [
    ({"shaking": 1.5, "heat": 58}, False),
    ({"shaking": 2.9, "heat": 71}, False),
    ({"shaking": 4.0, "heat": 50}, False),
    ({"shaking": 6.9, "heat": 63}, True),
    ({"shaking": 7.8, "heat": 72}, True),
    ({"shaking": 5.3, "heat": 59}, True),
    ({"shaking": 12.5, "heat": 70}, True),
    ({"shaking": 3.1, "heat": 94}, True),
    ({"shaking": None, "heat": 60}, False),
    ({"shaking": 2.2, "heat": 65}, False),
]
