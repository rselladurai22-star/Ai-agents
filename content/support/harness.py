"""Runs learner code and its tests. Used in the browser and by check_content.py."""
import contextlib
import importlib
import io
import json
import re
import sys
import traceback
import types

SUPPORT = ["sim_model", "shop", "clinic", "parcels", "hotel", "library"]
LIMIT = 20000


def _fresh():
    for name in [*SUPPORT, "your_code", "tests"]:
        sys.modules.pop(name, None)


def _error(exc):
    """A short traceback that shows only the learner's file."""
    if isinstance(exc, SyntaxError):
        return f"Line {exc.lineno}: {type(exc).__name__}: {exc.msg}"
    where = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == "your_code.py"]
    prefix = f"Line {where[-1].lineno}: " if where else ""
    return f"{prefix}{type(exc).__name__}: {exc}"


def _load(name, source):
    module = types.ModuleType(name)
    module.__file__ = f"{name}.py"
    sys.modules[name] = module
    exec(compile(source, f"{name}.py", "exec"), module.__dict__)
    return module


def run_code(source):
    """Run the file like a script."""
    _fresh()
    out, error = io.StringIO(), None
    with contextlib.redirect_stdout(out):
        try:
            exec(compile(source, "your_code.py", "exec"), {"__name__": "__main__"})
        except BaseException as exc:
            error = _error(exc)
    return json.dumps({"stdout": out.getvalue()[:LIMIT], "error": error, "trace": _trace()}, default=str)


def _trace():
    module = sys.modules.get("sim_model")
    return module.TRACE[-20:] if module else []


def run_tests(source, tests):
    """Run every test_ function against a freshly loaded copy of the learner's code."""
    names = re.findall(r"^def (test_\w+)", tests, re.M)
    results = []
    for name in names:
        _fresh()
        out, label, message = io.StringIO(), name, None
        with contextlib.redirect_stdout(out):
            try:
                _load("your_code", source)
                module = _load("tests", tests)
                fn = getattr(module, name)
                label = (fn.__doc__ or name).strip()
                fn()
            except AssertionError as exc:
                message = str(exc) or "The result was not what this test expects."
            except BaseException as exc:
                message = _error(exc)
        if label == name:
            found = re.search(rf'^def {name}\(.*?\):\n    """(.*?)"""', tests, re.M | re.S)
            label = found[1] if found else name
        results.append({"name": name, "label": label, "ok": message is None, "message": message,
                        "stdout": out.getvalue()[:LIMIT], "trace": [] if message is None else _trace()})
    return json.dumps({"results": results}, default=str)
