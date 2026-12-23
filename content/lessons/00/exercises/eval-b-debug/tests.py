import your_code as m

DRINKS = {"tea": 0.4, "coffee": 0.2, "water": 0.2, "juice": 0.1, "milk": 0.1}


def _counts(k, options=DRINKS):
    top = m.keep_top(options, k)
    answers = [m.pick(top, i / 1000) for i in range(1000)]
    return {word: answers.count(word) for word in top}


def test_ratio():
    """Tea is twice as likely as coffee, also after the others are removed"""
    got = _counts(2)
    assert abs(got.get("tea", 0) - 667) <= 2 and abs(got.get("coffee", 0) - 333) <= 2, f"In 1,000 choices: {got}"


def test_one():
    """With one word left, it is always chosen"""
    assert _counts(1) == {"tea": 1000}, f"Got: {_counts(1)}"


def test_all():
    """With every word kept, nothing changes"""
    got = _counts(5)
    assert abs(got.get("milk", 0) - 100) <= 2 and abs(got.get("tea", 0) - 400) <= 2, f"In 1,000 choices: {got}"


def test_sum():
    """What is kept adds up to 1"""
    total = sum(m.keep_top(DRINKS, 3).values())
    assert abs(total - 1) < 0.001, f"The shares add up to {total:.2f}, so part of the range from 0 to 1 belongs to no word."


def test_unchanged():
    """The original shares are not changed"""
    options = dict(DRINKS)
    m.keep_top(options, 2)
    assert options == DRINKS
