import random

import your_code as m
from strokes import EXAMPLES, FALLING, RISING


def _first(options):
    return options[0]


def _last(options):
    return options[-1]


def test_learn():
    """It writes down which row came after which"""
    got = m.learn([("a", "b"), ("a", "c")])
    assert got == {(0, m.START): ["a", "a"], (1, "a"): ["b", "c"]}, f"Got: {got!r}"


def test_middle():
    """After the middle row, all three strokes are possible"""
    got = (m.learn(EXAMPLES) or {}).get((3, "..#.."))
    assert len(got or []) == 3 and set(got) == {"...#.", "..#..", ".#..."}, f"All three examples have '..#..' in row 2. Got: {got!r}"


def test_draw():
    """It draws from top to bottom, and each row fits the row above"""
    got = m.draw(m.learn(EXAMPLES), _first)
    assert tuple(got or ()) == FALLING, f"When the first option is always chosen, the first example comes out. Got: {got!r}"


def test_new_picture():
    """It can draw a picture that nobody showed it"""
    turns = iter([0, 0, 0, 1, 0])
    got = m.draw(m.learn([FALLING, RISING]), lambda options: options[next(turns)])
    assert tuple(got or ()) == ("#....", ".#...", "..#..", ".#...", "#...."), f"Down to the middle like the first example, and on like the second. Got: {got!r}"


def test_height():
    """It works for pictures of another height"""
    got = m.draw(m.learn([("x", "y")]), _last, 2)
    assert tuple(got or ()) == ("x", "y"), f"Got: {got!r}"


def test_is_new():
    """It knows a copy from a new picture"""
    assert m.is_new(FALLING, EXAMPLES) is False and m.is_new(("#....",) * 5, EXAMPLES) is True


def test_nine():
    """From three examples come nine pictures, six of them new"""
    model = m.learn(EXAMPLES)
    random.seed(1)
    drawn = {tuple(m.draw(model)) for _ in range(500)}
    assert len(drawn) == 9 and sum(m.is_new(p, EXAMPLES) for p in drawn) == 6, f"Expected 9 different pictures. Got {len(drawn)}."
