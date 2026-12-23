import your_code as m
from lines import HORIZONTAL, VERTICAL


def test_vertical():
    """Vertical lines get a score above 0"""
    got = [m.score(p) for p in VERTICAL]
    assert got == [1, 1, 1], f"Got: {got}"


def test_horizontal():
    """Horizontal lines get a score below 0"""
    got = [m.score(p) for p in HORIZONTAL]
    assert got == [-1, -1, -1], f"One row detector reports 1, and it speaks against vertical. Got: {got}"


def test_two_lines():
    """Two vertical lines are twice as vertical"""
    got = m.score([1, 0, 1] * 3)
    assert got == 2, f"Two column detectors report 1, and no row is full. Got: {got}"


def test_scattered():
    """Three cells that aren't in a line mean nothing"""
    got = m.score([1, 0, 0, 0, 1, 0, 0, 0, 1])
    assert got == 0, f"No column and no row is full, so all the detectors are silent. Got: {got}"


def test_deeper():
    """It works for three layers as well"""
    got = m.score([1, 5], [[([1, -1], 0)], [([-1], 0)], [([1], 2)]])
    assert got == 2, f"The first layer gives 1 - 5, so 0. The second gives 0, and the last adds 2. Got: {got}"
