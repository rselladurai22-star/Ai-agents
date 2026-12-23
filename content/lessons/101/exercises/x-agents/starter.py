def run_agent(decide, tools, goal, max_steps=10):
    history = []
    for _ in range(max_steps):
        step = decide(goal, history)
        if step["action"] == "finish":
            return {"done": True, "history": history}
        result = tools[step["action"]](**step["input"])
        history.append({**step, "result": result})
    return {"done": False, "history": history}


if __name__ == "__main__":
    def decide(goal, history):
        return {"action": "finish"} if len(history) == goal else {"action": "look", "input": {"page": len(history)}}

    print(run_agent(decide, {"look": lambda page: "nothing"}, 3))
