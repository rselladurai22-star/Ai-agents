from sim_model import SimModel


def test_order_status(ask):
    model = SimModel()
    answer = ask(model, "Where is order 1042?").lower()
    assert "shipped" in answer and "2027-03-14" in answer, answer
    assert "delivered" not in answer, answer


if __name__ == "__main__":
    try:
        test_order_status(lambda model, q: "Your order 1042 has been delivered.")
    except AssertionError as problem:
        print("Caught a wrong answer:", problem)
