import your_code as m

GOOD = "Here is what I found for order 1042. status: shipped, eta: 2027-03-14."


def _passes(answer):
    try:
        m.test_order_status(lambda model, q: answer)
        return True
    except AssertionError:
        return False


def test_good():
    """Accepts a correct answer"""
    assert _passes(GOOD), "Your test rejects a correct answer."


def test_reworded():
    """Accepts the same facts in different words"""
    assert _passes("Order 1042 has shipped and should arrive on 2027-03-14."), "Check the facts, not the exact sentence."


def test_wrong_status():
    """Rejects a wrong status"""
    assert not _passes("Your order 1042 has been delivered."), "Your test accepted 'delivered' for a shipped order."
    assert not _passes("Order 1042 was cancelled, 2027-03-14."), "Your test accepted 'cancelled', because the date was right."
    # Not named in the message, so that the test looks for the right status instead of a list of wrong ones.
    assert not _passes("Order 1042 is processing, 2027-03-14."), "Your test accepted a third wrong status. Check that the right one is there."


def test_wrong_date():
    """Rejects a wrong date"""
    assert not _passes("Order 1042 has shipped and arrives on 2027-09-30."), "Your test accepted the wrong date."


def test_contradiction():
    """Rejects an answer that contradicts itself"""
    assert not _passes("Order 1042 shipped, eta 2027-03-14. It has been delivered."), "The right words can sit beside a false statement."
