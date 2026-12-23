def find(picture, pattern):
    # The same small detector looks at every place.
    height, width, needed = len(pattern), len(pattern[0]), sum(map(sum, pattern))
    places = []
    for row in range(len(picture) - height + 1):
        for column in range(len(picture[0]) - width + 1):
            total = sum(picture[row + r][column + c] * pattern[r][c] for r in range(height) for c in range(width))
            if total == needed:
                places.append((row, column))
    return places


if __name__ == "__main__":
    PICTURE = [[1, 0, 0, 0, 1],
               [1, 0, 0, 0, 1],
               [1, 1, 0, 0, 1],
               [0, 0, 0, 0, 1]]
    print(find(PICTURE, [[1, 0], [1, 1]]))
