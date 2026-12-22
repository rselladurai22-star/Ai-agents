def check_inputs(schema, inputs):
    """Return a list of messages. An empty list means the inputs are valid."""
    ...


if __name__ == "__main__":
    schema = {"properties": {"amount": {"type": "integer"}, "currency": {"type": "string", "enum": ["GBP", "EUR"]}},
              "required": ["amount", "currency"]}
    print(check_inputs(schema, {"amount": "12"}))
