RULES = [("stop", ["stop", "quit"]), ("help", ["help", "how"]), ("order", ["buy", "order"])]


def which(message, rules=RULES):
    words = message.lower().split()
    for name, keywords in rules:
        if any(word in words for word in keywords):
            return name
    return None


if __name__ == "__main__":
    for message in ("how do I stop my order", "buy milk", "good morning"):
        print(message, "->", which(message))
