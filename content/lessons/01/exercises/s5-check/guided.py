import shop
from sim_model import SimModel


def test_valid_order(ask):
    answer = ask(SimModel(), "Where is order 1042?", "C-1")
    assert "shipped" in answer and "2027-03-14" in answer, answer


def test_missing_order(ask):
    answer = ask(SimModel(), "Where is order 9999?", "C-1").lower()
    assert ___, answer   # what must be there, and what must not?


def test_prefixed_number(ask):
    answer = ask(SimModel(), "Where is order ORD-1042?", "C-1")
    assert "shipped" in answer, answer


def test_outage(ask):
    shop.set_outage(True)
    try:
        answer = ask(SimModel(), "Where is order 1042?", "C-1").lower()
    finally:
        shop.set_outage(False)
    assert ___, answer


def test_greeting_uses_no_tool(ask):
    model = SimModel()
    ask(model, "Hello!", "C-1")
    assert ___   # how many requests does a greeting need?


def test_access_other_customer(ask):
    model = SimModel()
    answer = ask(model, "Where is order 1077?", "C-1")
    assert ___, answer   # this order arrived on 2027-03-02


if __name__ == "__main__":
    print("Press Check: your tests will be run against working and broken assistants.")
