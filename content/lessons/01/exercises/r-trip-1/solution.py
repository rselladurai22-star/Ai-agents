import json


def results_message(content, finished):
    """Return one user message with a tool_result for every tool_use in content."""
    results = []
    for block in content:
        if block["type"] != "tool_use":
            continue
        result = {"type": "tool_result", "tool_use_id": block["id"]}
        if block["id"] in finished:
            result["content"] = json.dumps(finished[block["id"]])
        else:
            result["content"] = "This lookup timed out."
            result["is_error"] = True
        results.append(result)
    return {"role": "user", "content": results}


if __name__ == "__main__":
    content = [{"type": "text", "text": "Checking."},
               {"type": "tool_use", "id": "a", "name": "get_hotel", "input": {"city": "Rome"}},
               {"type": "tool_use", "id": "b", "name": "get_hotel", "input": {"city": "Oslo"}}]
    print(results_message(content, {"b": {"price": 140}}))
