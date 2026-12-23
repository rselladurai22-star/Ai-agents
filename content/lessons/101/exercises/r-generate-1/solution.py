def same(text):
    return " ".join(text.lower().split())


def check_ideas(ideas, known):
    if not ideas:
        return {"new": 0, "different": 0}
    old, made = {same(k) for k in known}, [same(i) for i in ideas]
    return {"new": sum(i not in old for i in made) / len(made), "different": len(set(made)) / len(made)}


if __name__ == "__main__":
    KNOWN = ["Blue Moon", "Red Fox"]
    print(check_ideas(["Red Moon", "blue  moon", "Red Moon", "Blue Fox"], KNOWN))
