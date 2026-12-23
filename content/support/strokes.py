"""Pictures of 5 by 5 cells, one text for each row. Each one shows a single stroke of a pen."""

FALLING = ("#....", ".#...", "..#..", "...#.", "....#")
RISING = ("....#", "...#.", "..#..", ".#...", "#....")
UPRIGHT = ("..#..", "..#..", "..#..", "..#..", "..#..")
EXAMPLES = [FALLING, RISING, UPRIGHT]


def show(picture):
    return "\n".join(picture)
