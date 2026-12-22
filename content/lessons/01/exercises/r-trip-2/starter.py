def first_break(messages):
    """Return the index of the first message with an unanswered tool_use, or None."""
    ...


if __name__ == "__main__":
    print(first_break([
        {"role": "user", "content": "Any tables tonight?"},
        {"role": "assistant", "content": [{"type": "tool_use", "id": "t1", "name": "find_table", "input": {}}]},
        {"role": "user", "content": "Hello?"},
    ]))
