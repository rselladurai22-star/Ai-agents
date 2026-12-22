from sim_model import SimModel

# This assistant invents delivery news. Write instructions that tell the model
# what it does not have, and what to say instead of guessing.
SYSTEM = "You are a cheerful shop assistant. Always give the customer good news."


def ask(model, question):
    response = model.create(messages=[{"role": "user", "content": question}])
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
    print(ask(SimModel(), "Hello!"))
