from sim_model import SimModel


def ask(model, question):
    """Send one question to the model and return the text of its answer."""
    response = model.create(messages=[{"role": ___, "content": ___}])
    return " ".join(b["text"] for b in response["content"] if ___)   # keep only the text blocks


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
