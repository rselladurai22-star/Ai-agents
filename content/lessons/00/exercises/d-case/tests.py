import your_code as m

COUNTS = m.train(m.SENT)


def test_capital():
    """'My' at the start of a sentence works like 'my'"""
    got = m.suggest(COUNTS, "My")
    assert got == "order", f"Got: {got!r}. Which words are in the counts?"


def test_signs():
    """A comma or a quotation mark after a word doesn't hide it"""
    for typed in ("late, my,", 'I said "my"', "MY..."):
        got = m.suggest(COUNTS, typed)
        assert got == "order", f"For {typed!r}, got: {got!r}"


def test_still():
    """What worked before still works"""
    got = [m.suggest(COUNTS, t) for t in ("where is my", "order", "zebra")]
    assert got == ["order", "is", None], f"Got: {got}"


def test_empty():
    """With nothing typed there is no suggestion, and no crash"""
    assert m.suggest(COUNTS, "") is None and m.suggest(COUNTS, " ?") is None


def test_counts():
    """Training still treats 'My' and 'my' as one word"""
    assert "My" not in COUNTS and COUNTS.get("my", {}).get("order") == 3, f"Got: {COUNTS.get('my')}"
