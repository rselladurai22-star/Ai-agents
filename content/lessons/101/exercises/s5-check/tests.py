import your_code as m


def _setup(answer, names=("buy", "refund")):
    done, asked = [], []
    tools = {name: (lambda name: lambda **inputs: done.append((name, inputs)) or f"{name} ok")(name) for name in ("look", "buy", "refund")}
    def ask(name, inputs):
        asked.append((name, dict(inputs)))
        return answer(name) if callable(answer) else answer
    got = m.guarded(tools, list(names), ask)
    assert isinstance(got, dict) and set(got) == set(tools), f"Return a dictionary with the same names. Got: {got!r}"
    return got, done, asked, tools


def test_free():
    """A harmless tool runs without a question"""
    got, done, asked, _ = _setup(False)
    assert got["look"](page=1) == "look ok" and asked == [] and done == [("look", {"page": 1})], f"Asked: {asked}, done: {done}"


def test_no():
    """After a no, nothing happens, and the agent is told"""
    got, done, asked, _ = _setup(False)
    said = got["buy"](item="tent")
    assert done == [], f"The tool ran although the person said no: {done}"
    assert isinstance(said, str) and len(said) > 5 and said != "buy ok", f"Return a text that says that it wasn't done. Got: {said!r}"


def test_yes():
    """After a yes, the tool runs with its inputs"""
    got, done, _, _ = _setup(True)
    assert got["buy"](item="tent") == "buy ok" and done == [("buy", {"item": "tent"})], f"Done: {done}"


def test_question():
    """The person sees the name of the tool and what it would do"""
    got, _, asked, _ = _setup(True)
    got["refund"](order=7, euros=30)
    assert asked == [("refund", {"order": 7, "euros": 30})], f"Asked: {asked}"


def test_each_time():
    """A yes counts once"""
    got, done, asked, _ = _setup(True)
    got["buy"](item="tent"), got["buy"](item="car")
    assert len(asked) == 2, f"Someone who agreed to a tent hasn't agreed to a car. Asked: {asked}"


def test_right_tool():
    """Each name keeps its own tool"""
    got, done, _, _ = _setup(lambda name: name == "buy")
    got["buy"](item="tent"), got["refund"](order=1)
    assert done == [("buy", {"item": "tent"})], f"The answer was yes for buy and no for refund. Done: {done}"


def test_only_yes():
    """No answer isn't a yes"""
    for answer in (None, "no"):
        got, done, _, _ = _setup(answer)
        got["buy"](item="tent")
        assert done == [], f"ask returned {answer!r}, and only True is a yes. Don't run the tool."


def test_unchanged():
    """The original tools stay as they were"""
    _, done, asked, tools = _setup(False)
    tools["buy"](item="tent")
    assert asked == [] and len(done) == 1, "Build a new dictionary, and don't change the one you were given."
