import your_code as m


def test_count():
    """Neighbours are counted over all the words"""
    got = dict(m.count_pairs([["l", "o", "w"], ["l", "o"]]))
    assert got == {("l", "o"): 2, ("o", "w"): 1}, f"Got: {got}"


def test_not_across():
    """A pair never crosses from one word to the next"""
    got = dict(m.count_pairs([["a"], ["b"]]))
    assert got == {}, f"\"a\" and \"b\" are in different words. Got: {got}"


def test_join():
    """Every occurrence is joined"""
    got = m.join_pair(list("banana"), ("a", "n"))
    assert got == ["b", "an", "an", "a"], f"Got: {got}"


def test_overlap():
    """A piece is used only once"""
    got = m.join_pair(["a", "a", "a"], ("a", "a"))
    assert got == ["aa", "a"], f"After joining the first two, carry on from the third. Got: {got}"


def test_new_list():
    """The original list is not changed"""
    word = list("low")
    m.join_pair(word, ("l", "o"))
    assert word == ["l", "o", "w"], "Build a new list. Someone else may still need the old one."


def test_learn():
    """From 'low low lower' it learns 'lo', then 'low'"""
    learned, words = m.learn("low low lower", 2)
    assert learned == ["lo", "low"], f"Got: {learned}"
    assert words == [["low"], ["low"], ["low", "e", "r"]], f"Got: {words}"
