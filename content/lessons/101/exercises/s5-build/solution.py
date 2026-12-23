from bistro import GOAL, Bistro, decide


def run_agent(decide, tools, goal, max_steps=8):
    history = []
    for _ in range(max_steps):
        step = decide(goal, history)
        if step["action"] == "finish":
            return {"done": True, "answer": step["answer"], "history": history}
        if step["action"] in tools:
            result = tools[step["action"]](**step["input"])
        else:
            result = f"error: there is no tool called {step['action']}"
        history.append({"action": step["action"], "input": step["input"], "result": result})
    return {"done": False, "answer": None, "history": history}


if __name__ == "__main__":
    for free in ({19: 6, 20: 4, 21: 8}, {19: 2, 20: 0, 21: 8}, {19: 0, 20: 1, 21: 2}):
        got = run_agent(decide, Bistro(free).tools(), GOAL)
        for step in got["history"]:
            print("  ", step["action"], step["input"], "->", step["result"])
        print(got["answer"], "\n")
