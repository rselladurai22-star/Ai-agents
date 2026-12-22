import shop

NOT_FOUND = {"error": "No order was found with that number.", "reason": "not_found"}


def get_order_for(customer_id, order_id):
    """Return {"status", "eta"} only if the order belongs to this customer.

    customer_id comes from the login session, never from the model.
    Think about what to return for an order that belongs to someone else.
    """
    order = shop.find_order(order_id)
    return {"status": order["status"], "eta": order["eta"]}


if __name__ == "__main__":
    print(get_order_for("C-1", 1042))   # their own order
    print(get_order_for("C-1", 1077))   # belongs to C-2
