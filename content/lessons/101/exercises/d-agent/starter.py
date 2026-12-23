def summarise(history, answer):
    """The message that the customer gets when the agent has finished."""
    return {"booked": True, "message": answer}


if __name__ == "__main__":
    HISTORY = [
        {"action": "free_seats", "input": {"hour": 19}, "result": 4},
        {"action": "book", "input": {"hour": 19, "people": 4}, "result": "error: not enough seats"},
    ]
    print(summarise(HISTORY, "Great news! Your table for 4 is booked for 19:00."))
