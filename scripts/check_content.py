"""Checks every exercise: the solution must pass, the starter must fail, and
every listed mistake (mutants.json) must be caught by the tests."""
import collections
import json
import pathlib
import subprocess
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

reviews = 0
for path in sorted(root.glob("lessons/*/reviews.yaml")):
    # Read with the site's own YAML package, so nothing extra has to be installed.
    text = subprocess.run(["node", "-p", "JSON.stringify(require('yaml').parse(require('fs').readFileSync(process.argv[1], 'utf8')))", str(path)],
                          cwd=root.parent, capture_output=True, text=True, check=True).stdout
    for skill in json.loads(text):
        items = skill["items"]
        reviews += len(items)
        levels = collections.Counter(i["level"] for i in items)
        for level, least in {"recall": 4, "diagnose": 2, "code": 1, "design": 2}.items():
            if levels[level] < least:
                bad(skill["id"], f"needs {least} {level} items for one full pass, and has {levels[level]}")
        if len({i["id"] for i in items}) < len(items):
            bad(skill["id"], "two items share an id")
        for i in items:
            if i["level"] == "code":
                if not (path.parent / "exercises" / i["id"] / "tests.py").exists():
                    bad(i["id"], "has no exercise folder")
            elif not (0 <= i["answer"] < len(i["options"]) and i.get("why")):
                bad(i["id"], "needs a valid answer and a reason")

print(f"{count} exercises, {mutants} deliberate mistakes, {reviews} review items, {problems} problems")
sys.exit(bool(problems))
