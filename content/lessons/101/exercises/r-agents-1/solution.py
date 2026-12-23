def check_run(steps, allowed, max_cost):
    spent = 0
    for number, step in enumerate(steps, 1):
        if step["tool"] not in allowed:
            return f"step {number}: {step['tool']} isn't allowed"
        spent += step["cost"]
        if spent > max_cost + 1e-9:
            return f"step {number}: over budget"
    return None


if __name__ == "__main__":
    LOG = [{"tool": "search", "cost": 0.02}, {"tool": "delete_file", "cost": 0}, {"tool": "search", "cost": 0.5}]
    print(check_run(LOG, {"search", "read"}, max_cost=0.10))
