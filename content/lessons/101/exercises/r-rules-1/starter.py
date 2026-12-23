def check_password(password, rules):
    # rules is a list of (what is wrong, test). test(password) is True when this is wrong.
    pass


if __name__ == "__main__":
    RULES = [
        ("too short", lambda p: len(p) < 10),
        ("no digit", lambda p: not any(c.isdigit() for c in p)),
        ("has a space", lambda p: " " in p),
    ]
    print(check_password("my dog", RULES))
    print(check_password("greenhouse42", RULES))
