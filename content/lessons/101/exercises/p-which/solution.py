SYSTEMS = {
    "tax form that adds up your income": {},
    "chess program that searches millions of moves": {"plays_or_decides_like_a_person": True},
    "spam filter trained on marked emails": {"learned_from_examples": True},
    "face unlock on a phone": {"learned_from_examples": True, "layers": 40},
    "chat assistant": {"learned_from_examples": True, "layers": 80, "makes_new_content": True},
    "chat assistant that books your train by itself": {"learned_from_examples": True, "layers": 80, "makes_new_content": True, "chooses_its_own_steps": True},
}


def kinds(system):
    learned = system.get("learned_from_examples", False)
    agent = system.get("chooses_its_own_steps", False)
    found = []
    if learned:
        found.append("machine learning")
        if system.get("layers", 0) >= 2:
            found.append("deep learning")
        if system.get("makes_new_content"):
            found.append("generative AI")
    if agent:
        found.append("agent")
    if found or system.get("plays_or_decides_like_a_person"):
        found.insert(0, "AI")
    return found


if __name__ == "__main__":
    for name, system in SYSTEMS.items():
        print(f"{name}: {kinds(system)}")
