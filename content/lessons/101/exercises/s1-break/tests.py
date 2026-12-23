import your_code as m


def test_class():
    """Someone who wants to cancel a class isn't told how to leave the gym"""
    got = m.reply("How do I cancel my class?")
    assert got and "class in the app" in got, f"Got: {got!r}"


def test_pool():
    """A question about the pool gets the times of the pool"""
    got = m.reply("When is the pool open?")
    assert got and "8 to 20" in got, f"Got: {got!r}"


def test_simple():
    """The short rules still work"""
    assert "Account page" in (m.reply("I want to cancel") or "") and "6 to 22" in (m.reply("When are you open?") or ""), "A message with only 'cancel' or only 'open' must get the general answer."


def test_any_order():
    """The order of the list no longer decides"""
    rules = [({"a"}, "one"), ({"a", "b", "c"}, "three"), ({"a", "b"}, "two")]
    for order in (rules, rules[::-1], [rules[1], rules[0], rules[2]]):
        got = m.reply("a b c", order), m.reply("a b", order), m.reply("a", order)
        assert got == ("three", "two", "one"), f"With the rules in the order {[r[1] for r in order]}, the messages 'a b c', 'a b' and 'a' got {got}."


def test_no_common_word():
    """The number of words decides, also when the rules have no word in common"""
    rules = [({"red"}, "one"), ({"blue", "green"}, "two")]
    got = m.reply("red blue green", rules), m.reply("red blue green", rules[::-1])
    assert got == ("two", "two"), f"Got: {got}"


def test_equal():
    """Of two equally exact rules, the first one wins"""
    got = m.reply("red blue", [({"red"}, "first"), ({"blue"}, "second")])
    assert got == "first", f"Got: {got!r}"


def test_none():
    """No rule fits: None"""
    assert m.reply("Is it raining?") is None
