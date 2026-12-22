import your_code as m

LONG = "Returns who is working on a given day. Use it for rota questions."


def _tool(description=LONG, properties=None, required=()):
    return {"name": "t", "description": description,
            "input_schema": {"type": "object", "properties": properties or {}, "required": list(required)}}


def _check(tool, expected):
    got = m.review_tool(tool)
    assert got == expected, f"Got {got!r}, expected {expected!r}."


def test_good():
    """A good tool has no problems"""
    _check(_tool(properties={"day": {"type": "string", "description": "For example 2027-05-01"}}, required=["day"]), [])


def test_description():
    """A short description is reported"""
    _check(_tool("Gets it."), ["description"])


def test_inputs():
    """Each input without a description is reported, in order"""
    _check(_tool(properties={"a": {"type": "string"}, "b": {"description": "The b"}, "c": {"description": ""}}), ["input:a", "input:c"])


def test_required():
    """Required names that are not inputs are reported"""
    _check(_tool(properties={"a": {"description": "The a"}}, required=["a", "z"]), ["required:z"])


def test_all():
    """All problems are reported together, in the stated order"""
    _check(_tool("", {"a": {}}, ["z"]), ["description", "input:a", "required:z"])


def test_missing_keys():
    """Missing keys do not crash it"""
    _check({"name": "t"}, ["description"])
