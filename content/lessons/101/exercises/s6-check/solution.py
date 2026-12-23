def route(message, rule, model, minimum=0.8):
    # The cheapest and safest step first. Each step passes on what it can't do.
    answer = rule(message)
    if answer is not None:
        return answer, "rule"
    answer, sure = model(message)
    if sure >= minimum:
        return answer, "model"
    return None, "person"


def summary(messages, rule, model, minimum=0.8):
    counts = {"rule": 0, "model": 0, "person": 0}
    for message in messages:
        counts[route(message, rule, model, minimum)[1]] += 1
    return counts


if __name__ == "__main__":
    def rule(message):
        return "track it on the Orders page" if "where is my order" in message else None

    def model(message):
        return ("returns", 0.93) if "send it back" in message else ("other", 0.41)

    for message in ("where is my order", "can i send it back", "my cat ate the manual"):
        print(message, "->", route(message, rule, model))
