def decide(goal, history):
    """Looks in one place after the other, until it finds the key."""
    if history and history[-1]["result"] == "found":
        return {"action": "finish", "answer": f"The key is in the {history[-1]['input']['place']}."}
    seen = [step["input"]["place"] for step in history]
    for place in goal["places"]:
        if place not in seen:
            return {"action": "look", "input": {"place": place}}
    return {"action": "finish", "answer": "The key is in none of these places."}


def run_agent(decide, tools, goal, max_steps=10):
    history = []
    for _ in range(max_steps):
        step = decide(goal, history)
        if step["action"] == "finish":
            return {"done": True, "answer": step["answer"], "steps": len(history)}
        result = tools[step["action"]](**step["input"])
        history.append({"action": step["action"], "input": step["input"], "result": result})
    return {"done": False, "answer": None, "steps": len(history)}


if __name__ == "__main__":
    look = {"look": lambda place: "found" if place == "drawer" else "nothing"}
    print(run_agent(decide, look, {"places": ["bag", "coat"]}))
    print(run_agent(decide, look, {"places": ["bag", "coat", "drawer"]}))
