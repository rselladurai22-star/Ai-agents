from sim_model import SimModel

PRICE_TOOL = {
    "name": "get_delivery_price",
    "description": "Get the price of delivery. Use it when a customer asks how much delivery costs.",
    "input_schema": {
        "type": "object",
        "properties": {
            "delivery_speed": {
                "type": "string",
                "enum": ["standard", "express"],
                "description": "The delivery speed the customer asked about",
            },
        },
        "required": ["delivery_speed"],
    },
}


if __name__ == "__main__":
    for q in ("How much is express delivery?", "What does standard delivery cost?"):
        print(q, "->", SimModel().create(tools=[PRICE_TOOL], messages=[{"role": "user", "content": q}])["content"])
