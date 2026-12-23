def can_win(stones):
    # Can the player whose turn it is force a win?
    pass


def best_move(stones):
    # How many stones to take: 1, 2 or 3.
    pass


if __name__ == "__main__":
    for stones in range(1, 13):
        print(stones, "stones: take", best_move(stones), "" if can_win(stones) else "(lost against a perfect player)")
