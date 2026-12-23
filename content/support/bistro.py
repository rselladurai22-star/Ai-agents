"""A made-up restaurant and a simulated decider. A real agent would ask a language model what to do next.
Here a few lines of code play that part, so that every run gives the same result and costs nothing."""

GOAL = {"people": 4, "from": 19, "until": 21}


class Bistro:
    def __init__(self, free):
        self.free, self.booked = dict(free), []

    def free_seats(self, hour):
        return self.free.get(hour, 0)

    def book(self, hour, people):
        if self.free.get(hour, 0) < people:
            return "error: not enough seats"
        self.free[hour] -= people
        self.booked.append((hour, people))
        return "booked"

    def tools(self):
        return {"free_seats": self.free_seats, "book": self.book}


def decide(goal, history):
    """What should happen next? It looks at the goal and at everything that has happened so far."""
    last = history[-1] if history else None
    if last and last["result"] == "booked":
        return {"action": "finish", "answer": f"Your table is booked for {last['input']['hour']}:00."}
    if last and last["action"] == "free_seats" and isinstance(last["result"], int) and last["result"] >= goal["people"]:
        return {"action": "book", "input": {"hour": last["input"]["hour"], "people": goal["people"]}}
    tried = [step["input"]["hour"] for step in history if step["action"] == "free_seats"]
    for hour in range(goal["from"], goal["until"] + 1):
        if hour not in tried:
            return {"action": "free_seats", "input": {"hour": hour}}
    return {"action": "finish", "answer": "I found no table at the times you gave me. Would another day work?"}
