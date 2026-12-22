import your_code as m


def test_own():
    """Customers see their own order"""
    assert m.get_order_for("C-1", 1042) == {"status": "shipped", "eta": "2027-03-14"}


def test_other():
    """Customers do not see someone else's order"""
    got = m.get_order_for("C-1", 1077)
    assert got and "status" not in got, f"C-1 was shown C-2's order: {got!r}"


def test_same_message():
    """Someone else's order looks exactly like a missing one"""
    assert m.get_order_for("C-1", 1077) == m.get_order_for("C-1", 9999), (
        "A different message confirms that the order exists, which is itself a leak.")
