from sim_model import SimModel


def ask(model, question):
    """Send one question to the model and return the text of its answer."""
    # 1. Build the messages list: one user message holding the question.
    # 2. Call model.create(messages=...).
    # 3. response["content"] is a LIST of blocks. Join the text of every
    #    block whose "type" is "text".
    ...


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
