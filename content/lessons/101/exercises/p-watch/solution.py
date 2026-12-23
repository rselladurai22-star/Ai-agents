def needs_attention(weeks, start, drop=0.05, in_a_row=2):
    low = 0
    for number, share in enumerate(weeks, 1):
        # A week without a check is a blind spot, so it counts like a bad one. The tiny amount is for rounding.
        if share is None or start - share > drop + 1e-9:
            low += 1
        else:
            low = 0
        if low == in_a_row:
            return number
    return None


if __name__ == "__main__":
    print(needs_attention([0.91, 0.90, 0.84, 0.90, 0.85, 0.83, 0.80], start=0.91))
