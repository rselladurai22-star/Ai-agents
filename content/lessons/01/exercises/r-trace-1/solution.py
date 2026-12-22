def first_fault(trace, number, status):
    """Return "tool_call", "tool_result", "answer" or None."""
    call = next((s for s in trace if s["step"] == "tool_call" and number in s["input"].values()), None)
    if call is None:
        return "tool_call"
    result = next((s for s in trace if s["step"] == "tool_result" and s["id"] == call["id"]), None)
    if result is None or not result["ok"] or result["content"].get("status") != status:
        return "tool_result"
    answer = next((s["text"] for s in trace if s["step"] == "answer"), "")
    return None if status in answer else "answer"


if __name__ == "__main__":
    print(first_fault([
        {"step": "question", "text": "Is booking 7731 confirmed?"},
        {"step": "tool_call", "id": "a", "name": "get_booking", "input": {"id": 7731}},
        {"step": "tool_result", "id": "a", "ok": True, "content": {"status": "waiting"}},
        {"step": "answer", "text": "Yes, it is confirmed."},
    ], 7731, "waiting"))
