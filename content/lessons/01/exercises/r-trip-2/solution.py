def _ids(message, kind, field):
    content = message["content"]
    return set() if isinstance(content, str) else {b[field] for b in content if b["type"] == kind}


def first_break(messages):
    """Return the index of the first message with an unanswered tool_use, or None."""
    for i, message in enumerate(messages):
        asked = _ids(message, "tool_use", "id")
        answered = _ids(messages[i + 1], "tool_result", "tool_use_id") if i + 1 < len(messages) else set()
        if asked - answered:
            return i
    return None


if __name__ == "__main__":
    print(first_break([
        {"role": "user", "content": "Any tables tonight?"},
        {"role": "assistant", "content": [{"type": "tool_use", "id": "t1", "name": "find_table", "input": {}}]},
        {"role": "user", "content": "Hello?"},
    ]))
