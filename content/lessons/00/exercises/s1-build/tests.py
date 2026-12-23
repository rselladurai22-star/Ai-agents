import your_code as m
from deliveries import PAST


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by


def test_guess():
    """At 4 minutes for each km, 3 km takes 12 minutes"""
    assert m.guess(4, 3) == 12, f"Got: {m.guess(4, 3)!r}"


def test_miss():
    """Misses are averaged, and too high doesn't cancel too low"""
    got = m.average_miss(4, [(1, 5), (2, 7)])
    assert near(got, 1), f"The guesses are 4 and 8, the real times 5 and 7. Both miss by 1, so the average is 1. Got: {got!r}"


def test_one_step():
    """One training step moves w by rate times nudge"""
    got = m.train([(2, 8)], steps=1, rate=0.1)
    assert near(got, 1.6), f"From w = 0 the guess is 0, so the nudge is (8 - 0) * 2 = 16, and 0.1 * 16 = 1.6. Got: {got!r}"


def test_average_nudge():
    """The nudge is an average over all the deliveries"""
    got = m.train([(1, 4), (3, 12)], steps=1, rate=0.1)
    assert near(got, 2), f"The two nudges are 4 and 36, so the average is 20, and 0.1 * 20 = 2. Got: {got!r}"


def test_learns():
    """After training, the guesses miss by less than a minute"""
    w = m.train(PAST)
    assert near(w, 4.13, 0.02), f"50 steps on PAST should give about 4.13. Got: {w!r}"
    assert m.average_miss(w, PAST) < 1


def test_other_data():
    """It learns a different number from different data"""
    w = m.train([(1, 10), (2, 20)])
    assert near(w, 10, 0.05), f"Here every km takes 10 minutes. Got: {w!r}"
