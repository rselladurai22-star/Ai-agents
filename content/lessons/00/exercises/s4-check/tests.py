import your_code as m


def near(a, b, by=0.005):
    return isinstance(a, (int, float)) and abs(a - b) <= by

WORDS = {"strange": 0.125, "good": 0.5, "purple": 0.125, "salty": 0.25}


def _is(got, **expected):
    assert isinstance(got, dict) and set(got) == set(expected), f"Expected only {', '.join(expected)}. Got: {got!r}"
    assert all(near(got[w], s) for w, s in expected.items()), f"Expected about {expected}. Got: {got}"


def test_two():
    """With 0.75, two words are kept and rescaled"""
    _is(m.keep_likely(WORDS, 0.75), good=0.667, salty=0.333)


def test_passes():
    """The word that takes the total past p is kept as well"""
    _is(m.keep_likely(WORDS, 0.6), good=0.667, salty=0.333)


def test_one():
    """With a very small p, the best word is still kept"""
    _is(m.keep_likely(WORDS, 0.1), good=1)


def test_all():
    """With 1, nothing is lost"""
    _is(m.keep_likely(WORDS, 1), good=0.5, salty=0.25, strange=0.125, purple=0.125)


def test_unchanged():
    """The original shares are not changed"""
    options = dict(WORDS)
    m.keep_likely(options, 0.75)
    assert options == WORDS, "Build a new dictionary."
