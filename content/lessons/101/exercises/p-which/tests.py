import your_code as m


def _is(system, *expected):
    got = m.kinds(system)
    assert got == list(expected), f"For {system} expected {list(expected)}. Got: {got!r}"


def test_plain():
    """An ordinary program is none of them"""
    _is({})
    _is({"learned_from_examples": False, "layers": 0, "makes_new_content": False, "chooses_its_own_steps": False, "plays_or_decides_like_a_person": False})


def test_rules():
    """A program that acts cleverly by rules is AI, and nothing more"""
    _is({"plays_or_decides_like_a_person": True}, "AI")


def test_learned():
    """What learned from examples is machine learning, and so also AI"""
    _is({"learned_from_examples": True}, "AI", "machine learning")
    _is({"learned_from_examples": True, "layers": 1}, "AI", "machine learning")
    _is({"learned_from_examples": True, "layers": 1, "makes_new_content": False}, "AI", "machine learning")


def test_deep():
    """Learning with several layers is deep learning"""
    _is({"learned_from_examples": True, "layers": 2}, "AI", "machine learning", "deep learning")


def test_generative():
    """A trained system that makes new content is generative AI"""
    _is({"learned_from_examples": True, "layers": 9, "makes_new_content": True}, "AI", "machine learning", "deep learning", "generative AI")
    _is({"learned_from_examples": True, "makes_new_content": True}, "AI", "machine learning", "generative AI")


def test_template():
    """Filling in a fixed letter isn't generative AI"""
    _is({"makes_new_content": True})


def test_layers_alone():
    """Layers without learning mean nothing"""
    _is({"layers": 3})


def test_agent():
    """An agent chooses its own steps. It can even do so by rules"""
    _is({"chooses_its_own_steps": True}, "AI", "agent")
    _is({"learned_from_examples": True, "layers": 80, "makes_new_content": True, "chooses_its_own_steps": True}, "AI", "machine learning", "deep learning", "generative AI", "agent")
