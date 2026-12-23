import your_code as m


def _best(shares):
    return max(shares, key=shares.get)


def test_train():
    """Songs are counted from the start of a playlist to its end"""
    got = m.train([["Sun", "Rain"], ["Sun"]])
    got = {k: dict(v) for k, v in got.items()} if isinstance(got, dict) else got
    assert got == {"<start>": {"Sun": 2}, "Sun": {"Rain": 1, "<end>": 1}, "Rain": {"<end>": 1}}, f"Got: {got}"


def test_not_across():
    """Nothing is counted from one playlist into the next"""
    got = m.train([["Sun"], ["Rain"]])
    assert got and set(got["Sun"]) == {"<end>"}, f"After 'Sun' only the end was seen. Got: {got}"


def test_chances():
    """Counts become shares that add up to 1"""
    got = m.chances({"Sun": {"Rain": 3, "<end>": 1}}, "Sun")
    assert got == {"Rain": 0.75, "<end>": 0.25}, f"Got: {got}"


def test_unseen():
    """A song it never saw has no shares"""
    assert m.chances({"Sun": {"Rain": 1}}, "Snow") == {}


def test_playlist():
    """A playlist stops at the end mark, without it"""
    got = m.make_playlist(m.train([["Sun", "Rain", "Wind"]]), _best)
    assert got == ["Sun", "Rain", "Wind"], f"Got: {got!r}"


def test_limit():
    """A playlist never gets longer than the limit"""
    got = m.make_playlist({"<start>": {"Sun": 1}, "Sun": {"Sun": 1}}, _best, limit=3)
    assert got == ["Sun", "Sun", "Sun"], f"Got: {got!r}"


def test_choose():
    """choose is given the shares, and its choice is used"""
    seen = []
    def worst(shares):
        seen.append(dict(shares))
        return min(shares, key=shares.get)
    got = m.make_playlist({"<start>": {"Sun": 3, "Rain": 1}, "Sun": {"<end>": 1}, "Rain": {"<end>": 1}}, worst)
    assert got == ["Rain"] and seen[0] == {"Sun": 0.75, "Rain": 0.25}, f"The playlist was {got!r}, and choose was given {seen}."
