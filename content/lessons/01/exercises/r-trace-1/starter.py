def first_fault(trace, number, status):
    """Return "tool_call", "tool_result", "answer" or None."""
    ...


if __name__ == "__main__":
    print(first_fault([
        {"step": "question", "text": "Is booking 7731 confirmed?"},
        {"step": "tool_call", "id": "a", "name": "get_booking", "input": {"id": 7731}},
        {"step": "tool_result", "id": "a", "ok": True, "content": {"status": "waiting"}},
        {"step": "answer", "text": "Yes, it is confirmed."},
    ], 7731, "waiting"))
