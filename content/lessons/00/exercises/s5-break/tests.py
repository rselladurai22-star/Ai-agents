import your_code as m
from words_map import PAGES


def test_refund():
    """A question about refunds finds the refund page"""
    got = m.search([0.9, 0.2, 0.1], PAGES)
    assert got[0] == "How to get your money back", f"The order was {got}. Compare the size of the numbers on each page."


def test_delivery():
    """A question about delivery finds the delivery page"""
    got = m.search([0.1, 0.9, 0.1], PAGES)
    assert got[0] == "When will my parcel arrive?", f"The order was {got}."


def test_all_titles():
    """Every page is still in the list, best first"""
    got = m.search([0.1, 0.1, 0.9], PAGES)
    assert sorted(got) == sorted(PAGES), f"Got: {got}"
    assert got[:2] == ["Change your password", "Full terms and conditions"], f"Got: {got}"


def test_length():
    """A page isn't better because it is longer"""
    got = m.search([1, 0.1], {"long, about something else": [50, 50], "short and right": [0.2, 0.02]})
    assert got[0] == "short and right", f"Got: {got}"


def test_direction():
    """The length of a list is the square root of its dot product with itself"""
    got = m.search([1, 0.9], {"one topic": [1, 0], "both topics": [1, 1]})
    assert got[0] == "both topics", f"[1, 0.9] and [1, 1] point almost the same way, with a similarity of 0.999. For [1, 0] it is 0.74. Adding up the numbers isn't the same as the length. Got: {got}"


def test_empty():
    """An empty page, all zeros, comes last and doesn't crash"""
    got = m.search([0.9, 0.2, 0.1], {"empty": [0, 0, 0], **PAGES})
    assert got[-1] == "empty", f"Got: {got}"
    got = m.search([1, 0], {"empty": [0, 0], "about something else": [0, 1]})
    assert got[-1] == "empty", f"The other page has a similarity of 0, so an empty page needs a value below every possible one. Got: {got}"
