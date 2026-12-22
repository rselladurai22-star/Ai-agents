from sim_model import SimModel

# Define a tool named get_delivery_price with one required input,
# delivery_speed, that can only be "standard" or "express".
PRICE_TOOL = {}


if __name__ == "__main__":
    for q in ("How much is express delivery?", "What does standard delivery cost?"):
        print(q, "->", SimModel().create(tools=[PRICE_TOOL], messages=[{"role": "user", "content": q}])["content"])
