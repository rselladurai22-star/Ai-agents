def fit_notes(notes, limit, count):
    """Choose which notes about a patient go into a request.

    Each note is {"text": ..., "always": True or False}, oldest first. count(text) gives its tokens.
    Notes with always=True are always included. Then add the newest others while they fit,
    and stop at the first that doesn't. Return the texts in their original order.
    """
    ...


if __name__ == "__main__":
    notes = [{"text": "allergic to penicillin", "always": True}, {"text": "had a cold in 2019", "always": False}, {"text": "knee pain since May", "always": False}]
    print(fit_notes(notes, 7, lambda text: len(text.split())))
