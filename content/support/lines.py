"""Pictures of 3 by 3 cells. 1 is a lit cell. The nine cells are listed row by row."""
import random

VERTICAL = [[1, 0, 0, 1, 0, 0, 1, 0, 0], [0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1]]
HORIZONTAL = [[1, 1, 1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 1, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0, 1, 1, 1]]

# A network that a person worked out. Each neuron is (weights, bias), and each layer is a list of neurons.
# Layer 1 has a detector for each column. Layer 2 adds up what they report.
BY_HAND = [
    [([1, 0, 0, 1, 0, 0, 1, 0, 0], -2), ([0, 1, 0, 0, 1, 0, 0, 1, 0], -2), ([0, 0, 1, 0, 0, 1, 0, 0, 1], -2)],
    [([1, 1, 1], 0)],
]


def show(picture):
    return "\n".join("".join("#" if cell else "." for cell in picture[i:i + 3]) for i in (0, 3, 6))


def train(steps=600, detectors=6, rate=0.05, seed=2):
    """Find the weights from the six pictures alone. Lesson F7 explains how this works."""
    rng = random.Random(seed)
    data = [(p, 1) for p in VERTICAL] + [(p, 0) for p in HORIZONTAL]
    hidden = [[[rng.uniform(-0.5, 0.5) for _ in range(9)], 0.1] for _ in range(detectors)]
    last = [[rng.uniform(-0.5, 0.5) for _ in range(detectors)], 0.0]
    for _ in range(steps):
        for picture, wanted in data:
            found = [max(0, sum(w * x for w, x in zip(weights, picture)) + bias) for weights, bias in hidden]
            miss = wanted - sum(w * f for w, f in zip(last[0], found)) - last[1]
            for n, value in enumerate(found):
                if value > 0:
                    step = rate * miss * last[0][n]
                    hidden[n][0] = [w + step * x for w, x in zip(hidden[n][0], picture)]
                    hidden[n][1] += step
                last[0][n] += rate * miss * value
            last[1] += rate * miss
    return [[(weights, bias) for weights, bias in hidden], [(last[0], last[1])]]
