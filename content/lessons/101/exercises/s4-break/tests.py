import random

import your_code as m
from strokes import EXAMPLES, FALLING, RISING


def _drawn(examples, times=600):
    random.seed(3)
    model = m.learn(examples)
    return {tuple(m.draw(model)) for _ in range(times)}


def test_new():
    """Some of its pictures are new"""
    new = _drawn(EXAMPLES) - set(EXAMPLES)
    assert new, "Every picture is a copy of an example."


def test_joined():
    """Each row still fits the row above it"""
    pairs = {(n, p[n], p[n + 1]) for p in EXAMPLES for n in range(4)}
    for picture in _drawn(EXAMPLES):
        for n in range(4):
            assert (n, picture[n], picture[n + 1]) in pairs, f"No example has {picture[n + 1]!r} below {picture[n]!r} in this place: {picture}"


def test_top():
    """The first row is the first row of an example"""
    got = {p[0] for p in _drawn(EXAMPLES)}
    assert got == {p[0] for p in EXAMPLES}, f"Got: {got}"


def test_all():
    """It finds all the pictures that can be put together"""
    got = _drawn([FALLING, RISING])
    assert len(got) == 4, f"Two upper halves and two lower halves make 4 pictures. Got {len(got)}."
