def chat_cost(turns, price_in, price_out):
    """What does a whole conversation cost?

    turns: a list of (question_tokens, reply_tokens), one for each turn.
    Prices are for a million tokens. Every request sends the whole conversation so far.
    """
    total = 0
    for question, reply in turns:
        total += question * price_in + reply * price_out
    return total / 1_000_000


if __name__ == "__main__":
    print("3 turns: ", chat_cost([(100, 200)] * 3, 2, 10))
    print("30 turns:", chat_cost([(100, 200)] * 30, 2, 10))
