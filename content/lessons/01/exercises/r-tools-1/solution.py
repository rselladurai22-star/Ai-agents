def review_tool(tool):
    """Return a list of problem codes. A good tool gives an empty list."""
    problems = []
    if len((tool.get("description") or "").strip()) < 30:
        problems.append("description")
    schema = tool.get("input_schema", {})
    inputs = schema.get("properties", {})
    problems += [f"input:{name}" for name, spec in inputs.items() if not spec.get("description")]
    problems += [f"required:{name}" for name in schema.get("required", []) if name not in inputs]
    return problems


if __name__ == "__main__":
    print(review_tool({
        "name": "get_shift",
        "description": "Gets it.",
        "input_schema": {"type": "object", "properties": {"day": {"type": "string"}}, "required": ["date"]},
    }))
