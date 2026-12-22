def build_messages(rows, question):
    """Return the messages for the next request."""
    messages = []
    for row in rows:
        if row["reply"] is not None:
            messages.append({"role": "user", "content": row["question"]})
            messages.append({"role": "assistant", "content": row["reply"]})
    messages.append({"role": "user", "content": question})
    return messages


if __name__ == "__main__":
    rows = [{"question": "Hi", "reply": "Hello!"}, {"question": "Is it open?", "reply": None}]
    print(build_messages(rows, "Are you open today?"))
