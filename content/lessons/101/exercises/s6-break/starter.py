# For each message: the language it was written in, and whether the answer was right.
RULES = [("english", True)] * 72 + [("english", False)] * 18 + [("polish", True)] * 8 + [("polish", False)] * 2
MODEL = [("english", True)] * 88 + [("english", False)] * 2 + [("polish", True)] * 1 + [("polish", False)] * 9


def share_right(results):
    return sum(right for _, right in results) / len(results)


def release(old, new):
    """Should the new version replace the old one?"""
    return share_right(new) > share_right(old)


if __name__ == "__main__":
    print("rules:", share_right(RULES), " model:", share_right(MODEL))
    print("release the model?", release(RULES, MODEL))
