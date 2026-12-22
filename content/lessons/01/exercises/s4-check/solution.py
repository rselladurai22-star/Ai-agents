import shop

NOT_FOUND = {"error": "No order was found with that number.", "reason": "not_found"}


def get_order_for(customer_id, order_id):
    """Return {"status", "eta"} only if the order belongs to this customer."""
    order = shop.find_order(order_id)
    if order is None or order["customer_id"] != customer_id:
        return NOT_FOUND
    return {"status": order["status"], "eta": order["eta"]}


if __name__ == "__main__":
    print(get_order_for("C-1", 1042))   # their own order
    print(get_order_for("C-1", 1077))   # belongs to C-2
