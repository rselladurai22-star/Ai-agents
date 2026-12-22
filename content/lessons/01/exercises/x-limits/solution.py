from sim_model import SimModel


def ask(model, question, facts=""):
    """Send one question, with any facts we have, and return the text of the answer."""
    content = f"Facts:\n{facts}\n\nQuestion: {question}" if facts else question
    response = model.create(messages=[{"role": "user", "content": content}])
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
