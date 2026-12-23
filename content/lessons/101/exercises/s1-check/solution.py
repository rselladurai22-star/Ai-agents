def can_win(stones):
    # A move is good if the other player can't win after it. With 0 stones left, the player to move has lost.
    return any(not can_win(stones - take) for take in (1, 2, 3) if take <= stones)


def best_move(stones):
    for take in (1, 2, 3):
        if take <= stones and not can_win(stones - take):
            return take
    return 1


if __name__ == "__main__":
    for stones in range(1, 13):
        print(stones, "stones: take", best_move(stones), "" if can_win(stones) else "(lost against a perfect player)")
