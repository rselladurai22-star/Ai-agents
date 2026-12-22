def clean(value, private):
    """Return a copy of value with private fields replaced by "[removed]"."""
    ...


if __name__ == "__main__":
    print(clean({"id": 5, "guest": {"Address": "2 High St", "nights": 3}}, ["address"]))
