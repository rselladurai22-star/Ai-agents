def find(picture, pattern):
    # Every place (row, column) where the pattern fits.
    pass


if __name__ == "__main__":
    PICTURE = [[1, 0, 0, 0, 1],
               [1, 0, 0, 0, 1],
               [1, 1, 0, 0, 1],
               [0, 0, 0, 0, 1]]
    print(find(PICTURE, [[1, 0], [1, 1]]))
