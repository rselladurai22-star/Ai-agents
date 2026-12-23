import your_code as m


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by


def _attend(text, meaning=None):
    got = m.attend("bank", text.split(), meaning or m.MEANING)
    assert isinstance(got, (tuple, list)) and len(got) == 2, f"Return two things: (weights, mixed). Got: {got!r}"
    return got


def test_weights():
    """There is one weight for each word, and they add up to 1"""
    weights, _ = _attend("she sat on the river bank")
    assert len(weights) == 6 and near(sum(weights), 1), f"Got: {weights}"


def test_looks():
    """'bank' looks hardest at 'river'"""
    weights, _ = _attend("she sat on the river bank")
    assert near(weights[4], 0.638) and near(weights[5], 0.235), f"Expected about 0.64 for 'river' and 0.23 for 'bank' itself. Got: {[round(w, 2) for w in weights]}"


def test_water():
    """Next to 'river', 'bank' is about water"""
    _, mixed = _attend("she sat on the river bank")
    assert near(mixed[0], 0.235) and near(mixed[1], 2.15, 0.01), f"Expected about [0.23, 2.15]. Got: {mixed}"


def test_money():
    """Next to 'money', the same word is about money"""
    _, mixed = _attend("she paid money into the bank")
    assert mixed[0] > 2 and mixed[1] < 0.3, f"Got: {mixed}"


def test_alone():
    """With nothing to look at, it keeps its own numbers"""
    weights, mixed = _attend("bank")
    assert near(weights[0], 1) and near(mixed[0], 1) and near(mixed[1], 1), f"Got: {(weights, mixed)}"
