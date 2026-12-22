TYPES = {"string": str, "integer": int, "boolean": bool}


def _right_type(value, name):
    if isinstance(value, bool):      # True is an int in Python
        return name == "boolean"
    return isinstance(value, TYPES[name])


def check_inputs(schema, inputs):
    """Return a list of messages. An empty list means the inputs are valid."""
    known = schema.get("properties", {})
    messages = [f"{name} is required" for name in schema.get("required", []) if name not in inputs]
    for name, value in inputs.items():
        spec = known.get(name)
        if spec is None:
            messages.append(f"{name} is not a known input")
        elif "type" in spec and not _right_type(value, spec["type"]):
            messages.append(f"{name} must be {spec['type']}")
        elif "enum" in spec and value not in spec["enum"]:
            messages.append(f"{name} must be one of: {', '.join(map(str, spec['enum']))}")
    return messages


if __name__ == "__main__":
    schema = {"properties": {"amount": {"type": "integer"}, "currency": {"type": "string", "enum": ["GBP", "EUR"]}},
              "required": ["amount", "currency"]}
    print(check_inputs(schema, {"amount": "12"}))
