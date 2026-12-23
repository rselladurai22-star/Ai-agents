# For each message: the language it was written in, and whether the answer was right.
RULES = [("english", True)] * 72 + [("english", False)] * 18 + [("polish", True)] * 8 + [("polish", False)] * 2
MODEL = [("english", True)] * 88 + [("english", False)] * 2 + [("polish", True)] * 1 + [("polish", False)] * 9


def share_right(results):
    return sum(right for _, right in results) / len(results)


def by_group(results):
    groups = {}
    for group, right in results:
        groups.setdefault(group, []).append((group, right))
    return {group: share_right(rows) for group, rows in groups.items()}


def release(old, new):
    """Better overall, and no group is worse off."""
    before, after = by_group(old), by_group(new)
    return share_right(new) > share_right(old) and all(group in after and after[group] >= share for group, share in before.items())


if __name__ == "__main__":
    print("rules:", share_right(RULES), by_group(RULES))
    print("model:", share_right(MODEL), by_group(MODEL))
    print("release the model?", release(RULES, MODEL))
