def route(message, rule, model, minimum=0.8):
    # Return two things: the answer, and who gave it ("rule", "model" or "person").
    pass


def summary(messages, rule, model, minimum=0.8):
    # How many messages went to each of the three?
    pass


if __name__ == "__main__":
    def rule(message):
        return "track it on the Orders page" if "where is my order" in message else None

    def model(message):
        return ("returns", 0.93) if "send it back" in message else ("other", 0.41)

    for message in ("where is my order", "can i send it back", "my cat ate the manual"):
        print(message, "->", route(message, rule, model))
