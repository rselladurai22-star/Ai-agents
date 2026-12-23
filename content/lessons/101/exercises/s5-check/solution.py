def guarded(tools, ask_first, ask):
    def with_question(name, tool):
        def run(**inputs):
            if ask(name, inputs) is not True:
                return "not done: a person said no"
            return tool(**inputs)
        return run

    return {name: with_question(name, tool) if name in ask_first else tool for name, tool in tools.items()}


if __name__ == "__main__":
    TOOLS = {"find_flight": lambda to: "LX318, 140 euros", "buy": lambda flight: f"bought {flight}"}
    safe = guarded(TOOLS, ["buy"], ask=lambda name, inputs: False)
    print(safe["find_flight"](to="Rome"))
    print(safe["buy"](flight="LX318"))
