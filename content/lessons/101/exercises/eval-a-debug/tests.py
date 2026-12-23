import your_code as m


def _run(places, where, **more):
    looked = []
    def look(place):
        looked.append(place)
        return "found" if place == where else "nothing"
    return m.run_agent(m.decide, {"look": look}, {"places": places}, **more), looked


def test_third():
    """It finds the key in the third place"""
    got, looked = _run(["bag", "coat", "drawer"], "drawer")
    assert got["done"] is True and "drawer" in got["answer"], f"It looked in {looked}. Got: {got}"


def test_once():
    """It looks in each place once"""
    got, looked = _run(["bag", "coat", "desk", "car"], "car")
    assert looked == ["bag", "coat", "desk", "car"], f"It looked in {looked}."


def test_nowhere():
    """When the key is nowhere, it says so"""
    got, _ = _run(["bag", "coat", "desk"], "moon")
    assert got["done"] is True and "none" in str(got["answer"]), f"Got: {got}"


def test_steps():
    """The number of steps is right"""
    got, looked = _run(["bag", "coat", "desk"], "desk")
    assert got["steps"] == 3, f"It looked in {looked}. Got: {got}"


def test_limit():
    """The limit still holds"""
    got, looked = _run([str(n) for n in range(30)], "29", max_steps=5)
    assert got["done"] is False and got["steps"] == 5 and len(looked) == 5, f"Got: {got} after {len(looked)} looks."
