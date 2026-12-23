# 1 is fraud, 0 is an honest payment. 1,000 payments, 10 of them fraud.
TRUTH = [1] * 10 + [0] * 990
MODELS = {
    "says never": [0] * 1000,
    "careful": [1] * 8 + [0] * 2 + [1] * 30 + [0] * 960,
    "says always": [1] * 1000,
}
MISSED, FALSE_ALARM = 200, 5  # euros for each fraud that gets through, and for each honest customer we call


def report(said, truth):
    right = sum(s == t for s, t in zip(said, truth))
    return {"right": right / len(truth)}


def better(models, truth):
    return max(models, key=lambda name: report(models[name], truth)["right"])


if __name__ == "__main__":
    for name, said in MODELS.items():
        print(name, report(said, TRUTH))
    print("We should use:", better(MODELS, TRUTH))
