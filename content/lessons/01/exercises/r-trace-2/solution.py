def clean(value, private):
    """Return a copy of value with private fields replaced by "[removed]"."""
    hidden = {name.lower() for name in private}
    if isinstance(value, dict):
        return {k: "[removed]" if str(k).lower() in hidden else clean(v, private) for k, v in value.items()}
    if isinstance(value, list):
        return [clean(v, private) for v in value]
    return value


if __name__ == "__main__":
    print(clean({"id": 5, "guest": {"Address": "2 High St", "nights": 3}}, ["address"]))
