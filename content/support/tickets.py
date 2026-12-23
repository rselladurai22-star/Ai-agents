"""Messages to a software company's help desk, each with the team that solved it."""

PRACTICE = [
    ("The invoice shows the wrong amount", "billing"),
    ("Please refund the second payment", "billing"),
    ("My card was charged twice this month", "billing"),
    ("I need a copy of my invoice", "billing"),
    ("The payment page refused my card", "billing"),
    ("The app crashes when I open it", "technical"),
    ("I see an error after the update", "technical"),
    ("The screen stays blank on my phone", "technical"),
    ("The app shows an error when I upload a photo", "technical"),
    ("It crashes on my phone every morning", "technical"),
    ("I forgot my password", "account"),
    ("Please change my email address", "account"),
    ("I can't sign in with my new password", "account"),
    ("Delete my profile and my email", "account"),
]

UNSEEN = [
    ("You charged my card twice, please refund it", "billing"),
    ("Where is the invoice for March?", "billing"),
    ("App crashes after the update!", "technical"),
    ("Error on upload", "technical"),
    ("How do I change my password?", "account"),
    ("What is the weather in Lisbon?", "account"),
]
