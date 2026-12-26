"""Runs learner code and its tests. Used in the browser and by check_content.py."""
import contextlib
import importlib
import io
import json
import math
import os
import re
import sys
import traceback
import types

# Every file beside this one can be imported by exercises. A new one needs no registration.
SUPPORT = [f[:-3] for f in sorted(os.listdir(os.path.dirname(os.path.abspath(__file__)))) if f.endswith(".py") and f != "harness.py"]
LIMIT = 20000


def _cut(text):
    return text if len(text) <= LIMIT else text[:LIMIT] + f"\n... The rest was left out. Only the first {LIMIT:,} characters are shown."


def _plain(value, depth=0):
    """Turn anything a learner can build into something JSON can carry."""
    if value is None or isinstance(value, (bool, str)):
        return value
    if depth > 30:
        return "..."
    if isinstance(value, dict):
        return {str(_plain(k, depth + 1)): _plain(v, depth + 1) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_plain(v, depth + 1) for v in value]
    if isinstance(value, float) and math.isfinite(value) or isinstance(value, int) and abs(value) < 2**53:
        return value
    try:
        return str(value)
    except Exception:
        return f"<{type(value).__name__} that can't be shown>"


def _fresh():
    for name in [*SUPPORT, "your_code", "tests"]:
        sys.modules.pop(name, None)


def _error(exc):
    """A short traceback that shows only the learner's file."""
    if isinstance(exc, SyntaxError):
        return f"Line {exc.lineno}: {type(exc).__name__}: {exc.msg}"
    where = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == "your_code.py"]
    prefix = f"Line {where[-1].lineno}: " if where else ""
    return f"{prefix}{type(exc).__name__}: {_plain(exc)}"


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
    return json.dumps(_plain({"stdout": _cut(out.getvalue()), "error": error, "trace": _trace()}))


def _trace():
    """What was sent to a simulated model, for the "Conversation" view. Any support file with a list called TRACE has one."""
    return [e for name in SUPPORT if name in sys.modules for e in getattr(sys.modules[name], "TRACE", [])][-20:]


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
                        "stdout": _cut(out.getvalue()), "trace": [] if message is None else _trace()})
    return json.dumps(_plain({"results": results}))
