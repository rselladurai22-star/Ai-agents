import shop
import your_code as m
from sim_model import call


def _run(*ids):
    seen, real = [], shop.find_order

    def counted(order_id):
        seen.append(order_id)
        return real(order_id)
    shop.find_order = counted
    results = m.results_for([call("get_order", {"order_id": i}, f"c{n}") for n, i in enumerate(ids)])
    return results, seen


def test_limit():
    """The fourth different order is refused, not looked up"""
    r, seen = _run(1001, 1042, 1055, 1077)
    assert len(seen) == 3, f"Made {len(seen)} lookups."
    assert r and [x["tool_use_id"] for x in r] == ["c0", "c1", "c2", "c3"], "Every call needs a result, even a refused one."
    assert r[3].get("is_error") is True and "imit" in r[3]["content"], "Explain the limit in the result."


def test_repeat():
    """Repeated orders are looked up once"""
    r, seen = _run(1042, 1042, 1001, 1042)
    assert seen == [1042, 1001], f"Looked up {seen}."
    assert r and all("shipped" in r[i]["content"] for i in (0, 1, 3))
