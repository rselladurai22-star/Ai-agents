"""Checks every exercise: the solution must pass, the starter must fail, and
every listed mistake (mutants.json) must be caught by the tests."""
import json
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parent.parent / "content"
sys.path.insert(0, str(root / "support"))
import harness  # noqa: E402

problems = count = mutants = 0


def bad(where, why):
    global problems
    problems += 1
    print(f"FAIL {where}: {why}")


def results(code, tests):
    return json.loads(harness.run_tests(code, tests))["results"]


for folder in sorted(root.glob("lessons/*/exercises/*")):
    count += 1
    where = folder.name
    starter, solution, tests = ((folder / f"{n}.py").read_text() for n in ("starter", "solution", "tests"))
    done = results(solution, tests)
    if not done:
        bad(where, "no tests found")
    for r in done:
        if not r["ok"]:
            bad(where, f"solution fails {r['name']}: {r['message']}")
    if all(r["ok"] for r in results(starter, tests)):
        bad(where, "the unfinished starter passes")
    run = json.loads(harness.run_code(solution))
    if run["error"]:
        bad(where, f"running the solution raises {run['error']}")
    path = folder / "mutants.json"
    for m in json.loads(path.read_text()) if path.exists() else []:
        mutants += 1
        if solution.count(m["find"]) < 1:
            bad(where, f"mutant '{m['name']}' does not match the solution")
        elif all(r["ok"] for r in results(solution.replace(m["find"], m["replace"]), tests)):
            bad(where, f"tests miss the mistake: {m['name']}")

print(f"{count} exercises, {mutants} deliberate mistakes, {problems} problems")
sys.exit(bool(problems))
