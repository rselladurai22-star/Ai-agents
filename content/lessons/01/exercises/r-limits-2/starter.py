def build_messages(rows, question):
    """Return the messages for the next request."""
    ...


if __name__ == "__main__":
    rows = [{"question": "Hi", "reply": "Hello!"}, {"question": "Is it open?", "reply": None}]
    print(build_messages(rows, "Are you open today?"))
