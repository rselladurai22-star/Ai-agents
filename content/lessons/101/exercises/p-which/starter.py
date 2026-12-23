SYSTEMS = {
    "tax form that adds up your income": {},
    "chess program that searches millions of moves": {"plays_or_decides_like_a_person": True},
    "spam filter trained on marked emails": {"learned_from_examples": True},
    "face unlock on a phone": {"learned_from_examples": True, "layers": 40},
    "chat assistant": {"learned_from_examples": True, "layers": 80, "makes_new_content": True},
    "chat assistant that books your train by itself": {"learned_from_examples": True, "layers": 80, "makes_new_content": True, "chooses_its_own_steps": True},
}


def kinds(system):
    # A list with the words that fit, from the widest to the narrowest:
    # "AI", "machine learning", "deep learning", "generative AI", "agent"
    pass


if __name__ == "__main__":
    for name, system in SYSTEMS.items():
        print(f"{name}: {kinds(system)}")
