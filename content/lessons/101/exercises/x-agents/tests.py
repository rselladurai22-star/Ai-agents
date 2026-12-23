import your_code as m


def _decide(goal, history):
    return {"action": "finish"} if len(history) == goal else {"action": "look", "input": {"page": len(history)}}


def _run(goal, **more):
    pages = []
    got = m.run_agent(_decide, {"look": lambda page: pages.append(page) or "nothing"}, goal, **more)
    assert isinstance(got, dict) and set(got) == {"done", "history", "spent"}, f"Return done, history and spent. Got: {got!r}"
    return got, pages


def test_free():
    """Without prices, it works as before and has spent 0"""
    got, pages = _run(3)
    assert got["done"] is True and pages == [0, 1, 2] and got["spent"] == 0, f"Got: {got}"
    assert [h["result"] for h in got["history"]] == ["nothing"] * 3, f"The history holds the result of each step. Got: {got['history']}"


def test_spent():
    """It adds up what its steps cost"""
    got, _ = _run(3, prices={"look": 2}, budget=100)
    assert got["done"] is True and got["spent"] == 6, f"Got: {got}"


def test_budget():
    """It stops before a step that it can't afford"""
    got, pages = _run(3, prices={"look": 2}, budget=5)
    assert got["done"] is False and pages == [0, 1] and got["spent"] == 4, f"Two steps cost 4, and a third would make 6. It looked at pages {pages}. Got: {got}"


def test_exact():
    """Spending exactly the budget is fine"""
    got, _ = _run(3, prices={"look": 2}, budget=6)
    assert got["done"] is True and got["spent"] == 6, f"Got: {got}"
    got, pages = _run(3, prices={"look": 0.1}, budget=0.3)
    assert got["done"] is True and len(pages) == 3, f"Three steps at 0.1 fit into 0.3. The computer adds them up to 0.30000000000000004. Got: {got}"


def test_steps():
    """The limit on steps still holds"""
    got, pages = _run(99, max_steps=4)
    assert got["done"] is False and len(pages) == 4, f"Got {len(pages)} steps."
