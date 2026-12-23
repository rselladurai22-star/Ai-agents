from deliveries import TOWN


def memorise(data):
    """It only remembers. For a distance it has not seen, it says 20."""
    seen = dict(data)
    return lambda km: seen.get(km, 20)


def line(data):
    """It learns two numbers: minutes for each km, and minutes to load the bike."""
    n = len(data)
    km_mean, min_mean = sum(km for km, _ in data) / n, sum(minutes for _, minutes in data) / n
    spread = sum((km - km_mean) ** 2 for km, _ in data)
    w = sum((km - km_mean) * (minutes - min_mean) for km, minutes in data) / spread if spread else 0
    return lambda km: min_mean + w * (km - km_mean)


def average_miss(model, data):
    return sum(abs(minutes - model(km)) for km, minutes in data) / len(data)


def compare(data, builders):
    """Build every model, score it, and return the winner's name and all the scores."""
    held_back = max(1, len(data) // 4)
    practice, unseen = data[:-held_back], data[-held_back:]
    scores = {}
    for name, build in builders.items():
        model = build(practice)
        scores[name] = average_miss(model, unseen)
    return min(scores, key=scores.get), scores


if __name__ == "__main__":
    print(compare(TOWN, {"memorise": memorise, "line": line}))
