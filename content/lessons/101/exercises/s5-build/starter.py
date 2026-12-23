from bistro import GOAL, Bistro, decide


def run_agent(decide, tools, goal, max_steps=8):
    history = []
    # Up to max_steps times:
    #   ask decide(goal, history) what to do
    #   "finish": return {"done": True, "answer": ..., "history": history}
    #   anything else: run the tool with that name, and add action, input and result to the history
    # Out of steps: {"done": False, "answer": None, "history": history}
    pass


if __name__ == "__main__":
    for free in ({19: 6, 20: 4, 21: 8}, {19: 2, 20: 0, 21: 8}, {19: 0, 20: 1, 21: 2}):
        got = run_agent(decide, Bistro(free).tools(), GOAL)
        for step in got["history"]:
            print("  ", step["action"], step["input"], "->", step["result"])
        print(got["answer"], "\n")
