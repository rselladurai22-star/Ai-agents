from sim_model import SimModel


def ask_with_usage(model, question):
    """Return {"text": ..., "tokens": ...}, where tokens is input plus output."""
    response = model.create(messages=[{"role": "user", "content": question}])
    usage = response["usage"]
    return {
        "text": " ".join(b["text"] for b in response["content"] if b["type"] == "text"),
        "tokens": usage["input_tokens"] + usage["output_tokens"],
    }


if __name__ == "__main__":
    print(ask_with_usage(SimModel(), "Hello!"))
    print(ask_with_usage(SimModel(), "Hello! " * 50))
