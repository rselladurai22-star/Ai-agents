def needs_attention(weeks, start, drop=0.05, in_a_row=2):
    # weeks: the share of right answers in each week, or None for a week in which nobody checked.
    # Return the number of the week (from 1) in which someone should look, or None.
    pass


if __name__ == "__main__":
    print(needs_attention([0.91, 0.90, 0.84, 0.90, 0.85, 0.83, 0.80], start=0.91))
