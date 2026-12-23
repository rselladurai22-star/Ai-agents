def summarise(history, answer):
    """The message that the customer gets when the agent has finished."""
    bookings = [step for step in history if step["action"] == "book"]
    # What the model says isn't proof. The result of the tool is.
    if any(step["result"] == "booked" for step in bookings):
        return {"booked": True, "message": answer}
    return {"booked": False, "message": "I couldn't book a table. Please try another time, or call us."}


if __name__ == "__main__":
    HISTORY = [
        {"action": "free_seats", "input": {"hour": 19}, "result": 4},
        {"action": "book", "input": {"hour": 19, "people": 4}, "result": "error: not enough seats"},
    ]
    print(summarise(HISTORY, "Great news! Your table for 4 is booked for 19:00."))
