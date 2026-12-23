import your_code as m


def by_letter(text):
    return len(text)


def test_fits():
    """Text that fits is returned whole"""
    assert m.cut_to_fit("one two", 7, by_letter) == "one two"


def test_whole_words():
    """A word is never cut in half"""
    got = m.cut_to_fit("one two three", 10, by_letter)
    assert got == "one two", f"'one two three' needs 13, and 'one two' needs 7. Got: {got!r}"


def test_uses_count():
    """The limit is in tokens, as counted by the function it is given"""
    got = m.cut_to_fit("one two three four", 3, lambda t: len(t.split()))
    assert got == "one two three", f"This counter gives each word one token. Got: {got!r}"


def test_spaces_count():
    """The spaces between words count too"""
    got = m.cut_to_fit("aa bb cc", 6, by_letter)
    assert got == "aa bb", f"Count the joined text, not each word alone: 'aa bb cc' needs 8. Got: {got!r}"


def test_from_the_start():
    """It stops at the first word that doesn't fit, and leaves no gap"""
    got = m.cut_to_fit("I am extraordinarily tired", 10, by_letter)
    assert got == "I am", f"'extraordinarily' doesn't fit, so the text ends before it. Without it, 'I am tired' says something else. Got: {got!r}"


def test_none():
    """If not even one word fits, the result is empty"""
    got = m.cut_to_fit("extraordinary", 5, by_letter)
    assert got == "", f"Got: {got!r}"
