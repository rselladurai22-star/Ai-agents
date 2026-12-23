def next_page(visits):
    """Learn which page to load early on a website."""
    counts = {}
    for visit in visits:
        for page, following in zip(visit, visit[1:]):
            after = counts.setdefault(page, {})
            after[following] = after.get(following, 0) + 1
    return {page: min(after, key=lambda p: (-after[p], p)) for page, after in counts.items()}


if __name__ == "__main__":
    print(next_page([["home", "shoes", "basket"], ["home", "shoes"], ["home", "help"]]))
