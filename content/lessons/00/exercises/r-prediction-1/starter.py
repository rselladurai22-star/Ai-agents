def next_page(visits):
    """Learn which page to load early on a website.

    visits is a list of visits, each a list of pages in order: [["home", "shoes", "basket"], ...]
    Return the page that most often comes next, for each page: {"home": "shoes", ...}
    For a tie, choose the first in the alphabet. A page that is always last isn't included.
    """
    ...


if __name__ == "__main__":
    print(next_page([["home", "shoes", "basket"], ["home", "shoes"], ["home", "help"]]))
