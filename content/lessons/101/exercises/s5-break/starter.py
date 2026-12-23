def stubborn(goal, history):
    """A decider that hopes for better luck. Language models do this too."""
    if history and history[-1]["result"] == "open":
        return {"action": "finish", "answer": "The library is open."}
    return {"action": "ask_library", "input": {"day": goal["day"]}}


def broken(day):
    raise ConnectionError("no answer")


def run_agent(decide, tools, goal, max_steps=20):
    history = []
    for _ in range(max_steps):
        step = decide(goal, history)
        if step["action"] == "finish":
            return {"done": True, "answer": step["answer"], "history": history}
        result = tools[step["action"]](**step["input"])
        history.append({"action": step["action"], "input": step["input"], "result": result})
    return {"done": False, "why": "out of steps", "history": history}


if __name__ == "__main__":
    print(run_agent(stubborn, {"ask_library": lambda day: "please try again"}, {"day": "Monday"}))
    print(run_agent(stubborn, {"ask_library": broken}, {"day": "Monday"}))
