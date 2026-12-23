import your_code as m


def test_take_all():
    """With 1, 2 or 3 stones left, it takes them all and wins"""
    got = [m.best_move(n) for n in (1, 2, 3)]
    assert got == [1, 2, 3], f"Got: {got}"


def test_four():
    """With 4 stones, the player to move is lost"""
    assert m.can_win(4) is False, "Whatever you take, the other player can take the rest."


def test_none_left():
    """With no stones left, the player to move has lost"""
    assert m.can_win(0) is False, "The other player has just taken the last stone."


def test_five():
    """With 5, 6 or 7 stones, it leaves 4 for the other player"""
    got = [m.best_move(n) for n in (5, 6, 7)]
    assert got == [1, 2, 3], f"Taking 1, 2 or 3 leaves 4, and then the other player is lost. Got: {got}"


def test_who_wins():
    """It knows for each number up to 13 whether it can win"""
    got = [n for n in range(1, 14) if not m.can_win(n)]
    assert got == [4, 8, 12], f"The numbers it calls lost: {got}"


def test_allowed():
    """Each move is allowed, also when the game is lost"""
    for n in range(1, 14):
        got = m.best_move(n)
        assert got in (1, 2, 3) and got <= n, f"With {n} stones it takes {got!r}."


def test_beats_everyone():
    """From 13 stones it wins against every possible player"""
    def wins(stones):
        left = stones - m.best_move(stones)
        return left == 0 or all(wins(left - take) for take in (1, 2, 3) if take <= left)
    assert wins(13), "There is a way to beat it."
