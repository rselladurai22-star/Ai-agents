import copy

import your_code as m


def _check(value, private, expected):
    got = m.clean(value, private)
    assert got == expected, f"Got {got!r}, expected {expected!r}."


def test_top():
    """A private field is replaced and the others stay"""
    _check({"id": 5, "address": "2 High St"}, ["address"], {"id": 5, "address": "[removed]"})


def test_deep():
    """It works inside dictionaries and lists"""
    _check([{"content": {"guests": [{"phone": "1", "name": "A"}]}}], ["phone"], [{"content": {"guests": [{"phone": "[removed]", "name": "A"}]}}])


def test_case():
    """Upper and lower case do not matter"""
    _check({"Address": "x", "PHONE": "y"}, ["address", "Phone"], {"Address": "[removed]", "PHONE": "[removed]"})


def test_whole_value():
    """A private field that holds a dictionary is replaced completely"""
    _check({"card": {"last4": "4417"}}, ["card"], {"card": "[removed]"})


def test_original():
    """The original is not changed"""
    value = {"a": [{"phone": "1"}]}
    before = copy.deepcopy(value)
    m.clean(value, ["phone"])
    assert value == before, "The original was changed."
