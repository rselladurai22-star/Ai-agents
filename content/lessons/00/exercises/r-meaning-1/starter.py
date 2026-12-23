def duplicates(articles, minimum):
    """Find news articles that probably tell the same story.

    articles is {title: numbers}. Return a list of pairs (title, title) with a similarity
    of at least minimum, in the order of the dictionary. Similarity is the dot of the two lists
    divided by both lengths. An article of only zeros is similar to nothing.
    """
    ...


if __name__ == "__main__":
    print(duplicates({"Storm hits coast": [0.9, 0.1], "Cup final tonight": [0.0, 1.0], "Coast battered by storm": [1.8, 0.3]}, 0.95))
