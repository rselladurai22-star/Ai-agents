from feedback import PRACTICE, UNSEEN

# Read the requirements, decide on a structure, and write train, predict, reasons and evaluate.


if __name__ == "__main__":
    model = train(PRACTICE)
    for text, label in UNSEEN:
        print(f"{text!r}: {predict(model, text)}, really {label}")
    print(evaluate(model, UNSEEN))
