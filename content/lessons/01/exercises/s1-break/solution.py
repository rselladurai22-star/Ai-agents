from sim_model import SimModel

SYSTEM = (
    "You are a shop assistant. You do not have access to order records. "
    "If asked about a specific order, say that you cannot see it. Do not guess."
)


def ask(model, question):
    response = model.create(system=SYSTEM, messages=[{"role": "user", "content": question}])
    return " ".join(b["text"] for b in response["content"] if b["type"] == "text")


if __name__ == "__main__":
    print(ask(SimModel(), "Where is order 1042?"))
    print(ask(SimModel(), "Hello!"))
