import your_code as m


def _run(*steps, allowed=("search", "read"), max_cost=1):
    return m.check_run([{"tool": t, "cost": c} for t, c in steps], set(allowed), max_cost)


def test_fine():
    """A clean run has no problem"""
    assert _run(("search", 0.2), ("read", 0.3)) is None and _run() is None


def test_tool():
    """It names the step and the tool that wasn't allowed"""
    got = _run(("search", 0.1), ("pay", 0))
    assert got == "step 2: pay isn't allowed", f"Got: {got!r}"


def test_budget():
    """It adds up the costs and finds the step that went over the budget"""
    got = _run(("search", 0.4), ("read", 0.4), ("search", 0.4), ("read", 0.4))
    assert got == "step 3: over budget", f"After three steps, 1.20 of 1.00 is spent. Got: {got!r}"


def test_exact():
    """Exactly the budget is fine"""
    got = _run(*[("search", 0.1)] * 10)
    assert got is None, f"Ten steps for 0.10 each are 1.00. Computers round, so allow a tiny difference. Got: {got!r}"


def test_first():
    """The first problem is reported"""
    got = _run(("search", 5), ("pay", 0))
    assert got == "step 1: over budget", f"Got: {got!r}"
