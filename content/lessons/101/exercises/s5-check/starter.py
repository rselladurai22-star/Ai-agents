def guarded(tools, ask_first, ask):
    # Return a new dictionary of tools. Those named in ask_first need a yes from a person.
    pass


if __name__ == "__main__":
    TOOLS = {"find_flight": lambda to: "LX318, 140 euros", "buy": lambda flight: f"bought {flight}"}
    safe = guarded(TOOLS, ["buy"], ask=lambda name, inputs: False)
    print(safe["find_flight"](to="Rome"))
    print(safe["buy"](flight="LX318"))
