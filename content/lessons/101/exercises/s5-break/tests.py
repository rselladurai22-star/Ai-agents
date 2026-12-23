import your_code as m


def _run(tool, **more):
    got = m.run_agent(m.stubborn, {"ask_library": tool}, {"day": "Monday"}, **more)
    assert isinstance(got, dict) and "done" in got, f"Got: {got!r}"
    return got


def test_stuck():
    """After the same step with the same result three times, it gives up"""
    got = _run(lambda day: "please try again")
    assert got["done"] is False and got.get("why") == "stuck" and len(got["history"]) == 3, f"Got done={got['done']}, why={got.get('why')!r} after {len(got['history'])} steps."


def test_patient():
    """A second try is fine when it helps"""
    answers = iter(["please try again", "please try again", "open"])
    got = _run(lambda day: next(answers))
    assert got["done"] is True, f"The third try worked. Got: {got}"


def test_failure():
    """A tool that fails doesn't stop the program. The failure is written down"""
    got = _run(m.broken)
    assert got["done"] is False and got.get("why") == "stuck", f"Got: {got}"
    said = str(got["history"][0]["result"]).lower()
    assert "error" in said and ("connection" in said or "no answer" in said), f"The result must say that there was an error, and what kind: a ConnectionError. Got: {got['history'][0]}"


def test_recovers():
    """After a failure, the next try can still succeed"""
    calls = []
    def shaky(day):
        calls.append(day)
        if len(calls) == 1:
            raise TimeoutError()
        return "open"
    got = _run(shaky)
    assert got["done"] is True and len(got["history"]) == 2, f"Got: {got}"


def test_different():
    """Steps that differ aren't a sign of being stuck"""
    def careful(goal, history):
        return {"action": "finish", "answer": "ok"} if len(history) == 6 else {"action": "look", "input": {"page": len(history)}}
    got = m.run_agent(careful, {"look": lambda page: "nothing"}, {})
    assert got["done"] is True, f"It looked at six different pages. Got: {got}"


def test_other_tools():
    """Different tools with the same input and the same result aren't a repetition"""
    def around(goal, history):
        return {"action": "finish", "answer": "ok"} if len(history) == 3 else {"action": ["map", "phone", "web"][len(history)], "input": {"day": "Monday"}}
    got = m.run_agent(around, {name: lambda day: "nothing" for name in ("map", "phone", "web")}, {})
    assert got["done"] is True, f"It asked three different tools once each. Got: {got}"


def test_in_between():
    """It also notices when other steps come in between"""
    def circles(goal, history):
        return {"action": "look", "input": {"page": len(history) % 2}}
    got = m.run_agent(circles, {"look": lambda page: "nothing"}, {})
    assert got.get("why") == "stuck" and len(got["history"]) == 5, f"Page 0, 1, 0, 1, 0: page 0 for the third time. Got why={got.get('why')!r} after {len(got['history'])} steps."


def test_limit():
    """The limit still holds"""
    got = m.run_agent(lambda goal, history: {"action": "look", "input": {"page": len(history)}}, {"look": lambda page: "x"}, {}, max_steps=4)
    assert got["done"] is False and got.get("why") == "out of steps" and len(got["history"]) == 4, f"Got: {got}"
