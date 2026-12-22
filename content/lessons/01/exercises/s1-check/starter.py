from sim_model import SimModel


def ask_with_usage(model, question):
    """Return {"text": ..., "tokens": ...}, where tokens is input plus output."""
    ...


if __name__ == "__main__":
    print(ask_with_usage(SimModel(), "Hello!"))
    print(ask_with_usage(SimModel(), "Hello! " * 50))
