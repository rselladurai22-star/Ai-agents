def check_run(steps, allowed, max_cost):
    # The first thing that is wrong in the log of an agent, or None.
    pass


if __name__ == "__main__":
    LOG = [{"tool": "search", "cost": 0.02}, {"tool": "delete_file", "cost": 0}, {"tool": "search", "cost": 0.5}]
    print(check_run(LOG, {"search", "read"}, max_cost=0.10))
