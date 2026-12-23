import your_code as m


def _best(shares):
    return max(shares, key=shares.get)


def test_train():
    """Letters are counted from the start of a name to its end"""
    got = m.train(["Bo", "Bob"])
    got = {k: dict(v) for k, v in got.items()} if isinstance(got, dict) else got
    assert got == {"^": {"b": 2}, "b": {"o": 2, "$": 1}, "o": {"$": 1, "b": 1}}, f"Got: {got}"


def test_not_across():
    """Nothing is counted from one name into the next"""
    got = m.train(["Al", "Bo"])
    assert got and set(got["l"]) == {"$"}, f"After 'l' only the end was seen. Got: {got}"


def test_chances():
    """Counts become shares that add up to 1"""
    got = m.chances({"a": {"b": 3, "$": 1}}, "a")
    assert got == {"b": 0.75, "$": 0.25}, f"Got: {got}"


def test_unseen():
    """A letter it never saw has no shares"""
    assert m.chances({"a": {"b": 1}}, "z") == {}


def test_name():
    """A name stops at the end mark, without it, and has a capital"""
    got = m.make_name(m.train(["Mia", "Mia"]), _best)
    assert got == "Mia", f"Got: {got!r}"


def test_limit():
    """A name never gets longer than the limit"""
    got = m.make_name({"^": {"a": 1}, "a": {"a": 1}}, _best, limit=4)
    assert got == "Aaaa", f"Got: {got!r}"


def test_choose():
    """choose is given the shares, and its choice is used"""
    seen = []
    def worst(shares):
        seen.append(dict(shares))
        return min(shares, key=shares.get)
    got = m.make_name({"^": {"a": 3, "b": 1}, "a": {"$": 1}, "b": {"$": 1}}, worst)
    assert got == "B" and seen[0] == {"a": 0.75, "b": 0.25}, f"The name was {got!r}, and choose was given {seen}."
