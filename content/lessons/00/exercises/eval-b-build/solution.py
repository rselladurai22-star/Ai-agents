import random

START, END = "<start>", "<end>"


def train(playlists):
    counts = {}
    for playlist in playlists:
        songs = [START, *playlist, END]
        for a, b in zip(songs, songs[1:]):
            after = counts.setdefault(a, {})
            after[b] = after.get(b, 0) + 1
    return counts


def chances(counts, song):
    after = counts.get(song, {})
    total = sum(after.values())
    return {b: n / total for b, n in after.items()}


def make_playlist(counts, choose, limit=10):
    playlist, last = [], START
    while len(playlist) < limit:
        shares = chances(counts, last)
        if not shares:
            break
        last = choose(shares)
        if last == END:
            break
        playlist.append(last)
    return playlist


if __name__ == "__main__":
    counts = train([["Sun", "Rain", "Wind"], ["Sun", "Wind"], ["Rain", "Wind"]])
    print(chances(counts, "<start>"))
    print(make_playlist(counts, lambda shares: random.choices(list(shares), list(shares.values()))[0]))
