from sim_model import SimModel


# This test passes for a good assistant. It also passes for a broken one that
# says every order was delivered. Make it strict enough to catch that.
def test_order_status(ask):
    answer = ask(SimModel(), "Where is order 1042?")
    assert answer
    assert "1042" in answer


if __name__ == "__main__":
    test_order_status(lambda model, q: "Your order 1042 has been delivered.")
    print("The test accepted a wrong answer.")
