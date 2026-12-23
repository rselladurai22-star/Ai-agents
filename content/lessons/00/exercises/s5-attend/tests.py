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


def test_other_word():
    """It works for any word, not only for 'bank'"""
    weights, _ = m.attend("river", "the river bank".split(), m.MEANING)
    assert near(weights[1], 0.997), f"The score of 'river' with itself is 0 * 0 + 3 * 3 = 9, and with 'bank' it is 3. So 'river' gets about 0.997. Got: {[round(w, 3) for w in weights]}"


def test_unknown_word():
    """A word without numbers of its own counts as [0, 0]"""
    try:
        weights, _ = m.attend("she", ["she", "sat"], m.MEANING)
    except KeyError:
        assert False, "'she' isn't in the list of meanings. Use meaning.get(word, [0, 0]) for the word itself as well."
    assert near(weights[0], 0.5), f"Both scores are 0, so both get 0.5. Got: {[round(w, 3) for w in weights]}"
    weights, _ = m.attend("she", ["she", "river"], m.MEANING)
    assert near(weights[0], 0.5), f"'she' counts as [0, 0], so its score with 'river' is 0 as well, and both get 0.5. Got: {[round(w, 3) for w in weights]}"


def test_other_meanings():
    """It uses the meanings that it is given"""
    weights, mixed = m.attend("bat", ["the", "bat"], {"bat": [2, 0]})
    assert near(weights[1], 0.982) and near(mixed[0], 1.964), f"With {{'bat': [2, 0]}}, 'bat' scores 4 with itself. Use the argument 'meaning', not the list MEANING. Got: {(weights, mixed)}"


def test_alone():
    """With nothing to look at, it keeps its own numbers"""
    weights, mixed = _attend("bank")
    assert near(weights[0], 1) and near(mixed[0], 1) and near(mixed[1], 1), f"Got: {(weights, mixed)}"
