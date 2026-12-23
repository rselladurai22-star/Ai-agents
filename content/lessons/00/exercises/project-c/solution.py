import re

from feedback import PRACTICE, UNSEEN


def words_of(text):
    return set(re.findall(r"[a-z0-9']+", text.lower()))


def train(examples):
    """For each word: how many examples of each label hold it?"""
    counts, labels = {}, {}
    for text, label in examples:
        labels[label] = labels.get(label, 0) + 1
        for word in words_of(text):
            by_label = counts.setdefault(word, {})
            by_label[label] = by_label.get(label, 0) + 1
    # A word that every label uses says nothing.
    useful = {word: by for word, by in counts.items() if len(by) < len(labels)}
    return {"words": useful, "labels": labels}


def votes(model, text):
    known = [model["words"][word] for word in words_of(text) if word in model["words"]]
    return {label: sum(by.get(label, 0) / sum(by.values()) for by in known) / len(known) for label in model["labels"]} if known else {}


def predict(model, text, minimum=0.6):
    shares = votes(model, text)
    if not shares:
        return {"label": None, "confidence": 0.0}
    best = max(shares, key=shares.get)
    return {"label": best if shares[best] >= minimum - 1e-9 else None, "confidence": shares[best]}


def reasons(model, text, label):
    """The known words that voted for the label, strongest first."""
    share = {}
    for word in words_of(text):
        by = model["words"].get(word, {})
        if by.get(label):
            share[word] = by[label] / sum(by.values())
    return sorted(share, key=lambda word: (-share[word], word))


def evaluate(model, examples):
    got = [(predict(model, text)["label"], label) for text, label in examples]
    usual = max(model["labels"], key=model["labels"].get)
    n = len(examples)
    return {
        "right": sum(a == b for a, b in got) / n,
        "unsure": sum(a is None for a, _ in got) / n,
        "baseline": sum(label == usual for _, label in examples) / n,
    }


if __name__ == "__main__":
    model = train(PRACTICE)
    for text, label in UNSEEN:
        print(f"{text!r}: {predict(model, text)}, really {label}")
    print(evaluate(model, UNSEEN))
