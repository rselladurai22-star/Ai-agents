from sim_model import SimModel


def ask(model, question):
    """Send one question to the model and return the text of its answer."""
    response = model.create(messages=[{"role": "user", "content": question}])
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
