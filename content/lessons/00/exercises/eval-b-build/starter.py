import random

START, END = "<start>", "<end>"


def train(playlists):
    """Count which song follows which. Every playlist begins after START and is followed by END.

    train([["Sun", "Rain"]]) gives {"<start>": {"Sun": 1}, "Sun": {"Rain": 1}, "Rain": {"<end>": 1}}
    """
    ...


def chances(counts, song):
    """The shares of what follows a song. {} for a song it never saw."""
    ...


def make_playlist(counts, choose, limit=10):
    """Begin at START. Each time, choose(shares) returns the next song.

    Stop at END, which is not part of the playlist, or after limit songs. Return a list.
    """
    ...


if __name__ == "__main__":
    counts = train([["Sun", "Rain", "Wind"], ["Sun", "Wind"], ["Rain", "Wind"]])
    print(chances(counts, "<start>"))
    print(make_playlist(counts, lambda shares: random.choices(list(shares), list(shares.values()))[0]))
