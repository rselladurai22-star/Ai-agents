import shop
from sim_model import SimModel

# Each test receives ask(model, question, customer_id) and returns nothing.
# The signed-in customer is "C-1", who owns 1001, 1042 and 1055. Order 1077
# belongs to C-2. Order 9999 does not exist.
#
# Write at least six tests, one for each risk:
#   a valid order, a missing order, a number written as "ORD-1042",
#   an outage, a greeting that needs no tool, and another customer's order.
#
# After a call, model.requests holds everything that was sent to the model.


def test_valid_order(ask):
    answer = ask(SimModel(), "Where is order 1042?", "C-1")
    assert "shipped" in answer, answer


if __name__ == "__main__":
    print("Press Check: your tests will be run against working and broken assistants.")
