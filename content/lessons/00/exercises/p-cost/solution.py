def chat_cost(turns, price_in, price_out):
    """What does a whole conversation cost? Every request sends the whole conversation so far."""
    total = sent = 0
    for question, reply in turns:
        sent = sent + question
        total = total + sent * price_in + reply * price_out
        sent = sent + reply
    return total / 1_000_000


if __name__ == "__main__":
    print("3 turns: ", chat_cost([(100, 200)] * 3, 2, 10))
    print("30 turns:", chat_cost([(100, 200)] * 30, 2, 10))
