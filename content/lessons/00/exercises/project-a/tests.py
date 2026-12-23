import random

import your_code as m
from replies import NEWER, SENT


def _model():
    return m.train(SENT)


def test_train():
    """It counts after one word and after two"""
    model = m.train(["Thank you for it.", "Thank you."])
    assert isinstance(model, dict), f"train returned {model!r}."
    got = {k: dict(v) for k, v in model.items()}
    assert got.get(("thank",)) == {"you": 2} and got.get(("thank", "you")) == {"for": 1, ".": 1}, f"Got: {got}"


def test_not_across():
    """Nothing is counted from one reply into the next"""
    got = m.train(["Hello.", "Bye."])
    assert (".",) not in got, f"In this data, nothing follows a full stop. Got: {got}"


def test_two_words():
    """The last two words are used when they were seen"""
    got = m.suggest(_model(), "Your refund")
    assert got and got[0] == ("is", 1.0), f"Got: {got!r}"
    got = m.suggest(_model(), "for your")
    assert [w for w, _ in got] == ["message", "order", "patience"], f"After 'for your' come message, order and patience. Got: {got!r}"


def test_one_word():
    """Otherwise the last word alone is used"""
    got = m.suggest(_model(), "Dear customer, please")
    assert got and got[0] == ("send", 1.0), f"'customer please' was never sent, and 'please' was. Got: {got!r}"


def test_shares():
    """Shares are out of everything that followed, even when only the best are shown"""
    got = m.suggest(_model(), "we", 1)
    assert len(got) == 1 and got[0][0] == "are" and abs(got[0][1] - 0.6) < 0.01, f"'we' is followed by 'are' 3 times and by 'will' twice. Got: {got!r}"


def test_capitals():
    """Capitals and signs make no difference"""
    assert m.suggest(_model(), "THANK") == m.suggest(_model(), "thank") != [], f"Got: {m.suggest(_model(), 'THANK')!r}"


def test_nothing():
    """If nothing is known, the list is empty"""
    assert m.suggest(_model(), "zebra") == [] and m.suggest(_model(), "") == []


def test_write_zero():
    """At temperature 0 the text is always the same"""
    got = {str(m.write(_model(), "Your", 0, random.Random(n))).lower() for n in range(5)}
    assert got == {"your order is on its way ."}, f"Expected 'your order is on its way .' each time. Capitals don't matter. Got: {got}"


def test_write_warm():
    """At temperature 1 it varies, and unlikely words appear too"""
    rng = random.Random(3)
    got = [m.write(_model(), "Thank you for your", 1, rng) for _ in range(60)]
    ends = {text.split()[4].lower() for text in got if text}
    assert ends == {"message", "order", "patience"}, f"In 60 tries, the next words were {ends}."


def test_write_temperature():
    """A low temperature chooses the best word more often than a high one"""
    def share(temperature):
        rng = random.Random(5)
        return sum(m.write(_model(), "We", temperature, rng).split()[1] == "are" for _ in range(400)) / 400
    low, one, high = share(0.2), share(1), share(5)
    assert low > 0.8 and abs(one - 0.6) < 0.08 and 0.45 < high < 0.58, f"'are' was chosen {low:.0%} of the time at 0.2 (expected about 88%), {one:.0%} at 1 (60%) and {high:.0%} at 5 (52%)."


def test_write_near_zero():
    """A temperature just above 0 works too"""
    got = str(m.write(_model(), "Your", 0.001, random.Random(1))).lower()
    assert got == "your order is on its way .", f"Got: {got!r}"
    got = m.write(m.train(["go a", "go b", "go c", "go d"]), "go", 0.001, random.Random(1))
    assert got in ("go a", "go b", "go c", "go d"), f"Got: {got!r}"


def test_write_every_word():
    """Every word that was seen has a chance, not only the best three"""
    model, rng = m.train(["go a", "go b", "go c", "go d"]), random.Random(2)
    got = {m.write(model, "go", 1, rng) for _ in range(100)}
    assert got == {"go a", "go b", "go c", "go d"}, f"Four words can follow 'go'. In 100 tries, got: {sorted(got)}"


def test_write_question():
    """A question mark and an exclamation mark end a reply as well"""
    got = m.write(m.train(["is it here ? yes"]), "is", 0, random.Random(1))
    assert got == "is it here ?", f"Got: {got!r}"
    got = str(m.write(m.train(["oh no ! yes"]), "oh", 0, random.Random(1))).lower()
    assert got == "oh no !", f"An exclamation mark ends a reply too. Got: {got!r}"


def test_write_stops():
    """It stops at the limit, and when nothing is known"""
    loop = m.train(["go go go go"])
    assert m.write(loop, "go", 0, random.Random(1), limit=4) == "go go go go go"
    assert m.write(loop, "zebra", 0, random.Random(1)) == "zebra"


def test_score():
    """The score is the share of words among the top three"""
    model = m.train(["a b c."])
    got = m.score(model, ["a b c.", "a x"])
    assert abs(got - 0.75) < 0.01, f"b, c and the full stop are found, and x is not. That is 3 of 4. Got: {got!r}"
    assert m.score(model, []) == 0
    assert m.score(_model(), NEWER) > 0.6, f"On the newer replies, got: {m.score(_model(), NEWER)!r}"
