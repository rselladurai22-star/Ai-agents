def run_agent(decide, tools, goal, max_steps=10, prices=None, budget=float("inf")):
    history, spent = [], 0
    for _ in range(max_steps):
        step = decide(goal, history)
        if step["action"] == "finish":
            return {"done": True, "history": history, "spent": spent}
        price = (prices or {}).get(step["action"], 0)
        # Check before the step. Afterwards the money is gone. The tiny amount is for rounding.
        if spent + price > budget + 1e-9:
            break
        spent += price
        result = tools[step["action"]](**step["input"])
        history.append({**step, "result": result})
    return {"done": False, "history": history, "spent": spent}


if __name__ == "__main__":
    def decide(goal, history):
        return {"action": "finish"} if len(history) == goal else {"action": "look", "input": {"page": len(history)}}

    print(run_agent(decide, {"look": lambda page: "nothing"}, 3, prices={"look": 2}, budget=5))
