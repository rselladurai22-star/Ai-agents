import math


def worth_it_from(manual_minutes, build_hours, upkeep_hours, months):
    if manual_minutes <= 0:
        return None
    # What the automatic way costs for each month, spread over the time it is used
    hours = build_hours / months + upkeep_hours
    return math.ceil(hours * 60 / manual_minutes - 1e-9)


if __name__ == "__main__":
    print(worth_it_from(manual_minutes=2, build_hours=80, upkeep_hours=3, months=12))
