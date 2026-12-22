def review_tool(tool):
    """Return a list of problem codes. A good tool gives an empty list."""
    ...


if __name__ == "__main__":
    print(review_tool({
        "name": "get_shift",
        "description": "Gets it.",
        "input_schema": {"type": "object", "properties": {"day": {"type": "string"}}, "required": ["date"]},
    }))
