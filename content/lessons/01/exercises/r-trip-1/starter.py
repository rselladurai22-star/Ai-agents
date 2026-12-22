import json


def results_message(content, finished):
    """Return one user message with a tool_result for every tool_use in content."""
    ...


if __name__ == "__main__":
    content = [{"type": "text", "text": "Checking."},
               {"type": "tool_use", "id": "a", "name": "get_hotel", "input": {"city": "Rome"}},
               {"type": "tool_use", "id": "b", "name": "get_hotel", "input": {"city": "Oslo"}}]
    print(results_message(content, {"b": {"price": 140}}))
