import your_code as m

G = {"a": {"b": 0.5, "c": 0.5}, "b": {"c": 0.25}, "c": {"d": 1.0}}


def _is(text, expected):
    got = m.surprise(G, text)
    assert isinstance(got, (int, float)) and abs(got - expected) < 0.01, f"For {text!r}, expected about {expected}. Got: {got!r}"


def test_one():
    """A share of 0.5 is a surprise of 1"""
    _is("a b", 1)


def test_average():
    """The surprises are averaged"""
    _is("a b c d", 1)  # 1, 2 and 0


def test_sure():
    """No surprise when the model was certain"""
    _is("c d", 0)


def test_unknown():
    """A word it never expected is a big surprise, not a crash"""
    _is("a z", 9.97)
    _is("z a", 9.97)


def test_short():
    """One word, or none, gives 0"""
    _is("a", 0)
    _is("", 0)
