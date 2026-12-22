import re


def unsupported_numbers(answer, facts):
    """Return the numbers in answer that do not appear in facts."""
    ...


if __name__ == "__main__":
    facts = "Hotel Sol: 3 nights, 1,250 euros, check-in 15:00."
    print(unsupported_numbers("Your 3 nights cost 1250 euros, with a 20 euro discount.", facts))
