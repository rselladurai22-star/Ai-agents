"""Words as lists of numbers. A real model learns hundreds or thousands of numbers for each word.
Here there are three, and people chose them: how much is it about animals, food and travel?"""

WORDS = {
    "cat": [0.9, 0.1, 0.0],
    "kitten": [0.8, 0.2, 0.0],
    "dog": [0.9, 0.0, 0.2],
    "pizza": [0.0, 0.9, 0.1],
    "soup": [0.1, 0.8, 0.0],
    "train": [0.0, 0.1, 0.9],
    "airport": [0.1, 0.2, 0.9],
}

# Help pages, already turned into numbers: refunds, delivery, account.
# The last page is very long. It mentions a little of everything, many times.
PAGES = {
    "How to get your money back": [0.9, 0.1, 0.0],
    "When will my parcel arrive?": [0.1, 0.9, 0.0],
    "Change your password": [0.0, 0.1, 0.9],
    "Full terms and conditions": [3.0, 3.0, 3.0],
}
