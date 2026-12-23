import your_code as m
from mangoes import NEW, PRACTICE


def test_line():
    """At the line or above it, a mango counts as ripe"""
    got = [m.says_ripe(5, s) for s in (4.9, 5, 5.1)]
    assert got == [False, True, True], f"For a line at 5 and a softness of 4.9, 5 and 5.1. Got: {got}"


def test_mistakes():
    """Both kinds of mistake are counted"""
    got = [m.mistakes(line, PRACTICE) for line in (3, 5.5, 7)]
    assert got == [4, 1, 4], f"For the lines 3, 5.5 and 7 on the practice mangoes. Got: {got}"


def test_learn():
    """It finds the line with the fewest mistakes"""
    got = m.learn(PRACTICE)
    assert got == 5.5, f"The line 5.5 makes one mistake, and no other makes so few. Got: {got!r}"


def test_other():
    """With other examples it learns another line"""
    got = m.learn([(9, True), (2, False), (8, True), (7.5, False)])
    assert got == 8, f"Nothing about mangoes may be written into the program. Got: {got!r}"


def test_first():
    """The first example can be the best line"""
    got = m.learn([(4, True), (6, True), (1, False)])
    assert got == 4, f"Got: {got!r}"


def test_new():
    """On new mangoes, the learned line does better than the expert's 7"""
    learned, expert = m.mistakes(m.learn(PRACTICE), NEW), m.mistakes(7, NEW)
    assert (learned, expert) == (1, 3), f"Expected 1 mistake for the learned line and 3 for the expert. Got: {learned} and {expert}"
