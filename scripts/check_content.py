"""Checks every exercise: the solution must pass, the starter must fail, and
every listed mistake (mutants.json) must be caught by the tests, and every
right answer written another way (accepted.json) must pass.

Give the numbers of lessons to check only those: check_content.py 102 103"""
import collections
import json
import multiprocessing
import os
import pathlib
import re
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parent.parent / "content"
sys.path.insert(0, str(root / "support"))
import harness  # noqa: E402

import sim_model  # noqa: E402
import time  # noqa: E402

only = {n.zfill(2) for n in sys.argv[1:]}
folders = [f for f in sorted(root.glob("lessons/*")) if not only or f.name in only]
if missing := only - {f.name for f in folders}:
    sys.exit(f"There is no lesson {', '.join(sorted(missing))}.")
totals = collections.Counter()


def bad(where, why):
    totals["problems"] += 1
    print(f"FAIL {where}: {why}")


def files(name):
    """The files with this name in the lessons to check."""
    return [path for f in folders for path in sorted(f.glob(name))]


def results(code, tests):
    return json.loads(harness.run_tests(code, tests))["results"]


def fill(guided, solution):
    """Put the solution's code into the blanks. Returns None if the rest differs from the solution."""
    bare = re.sub(r"(?m)(^.*___.*?)\s{2,}#.*$", r"\1", guided)
    plain = re.sub(r"(?m)^(.*\S)\s{2,}#.*$", r"\1", solution)
    bare = re.sub(r"(?m)^(.*\S)\s{2,}#.*$", r"\1", bare)
    found = re.fullmatch("(.+?)".join(map(re.escape, bare.split("___"))), plain, re.S)
    if not found:
        return None
    parts = guided.split("___")
    return "".join(a + b for a, b in zip(parts, [*found.groups(), ""]))


# The site's own YAML package, so nothing extra has to be installed.
_yaml = json.loads(subprocess.run(
    ["node", "-e", "const y = require('yaml'), f = require('fs'); console.log(JSON.stringify(Object.fromEntries(process.argv.slice(1).map((p) => [p, y.parse(f.readFileSync(p, 'utf8'))]))))",
     *map(str, files("*.yaml"))], cwd=root.parent, capture_output=True, text=True, check=True).stdout)


def read_yaml(path):
    return _yaml[str(path)]


# The simulated model reads the learner's text with patterns. A badly written one takes minutes on a long, repetitive text.
for piece in ("tell the customer ", "Say it already just all ", "if a a a a ", "never say you cannot see ", "for a ", "give the a an any ", "x", " ", "\n"):
    began = time.perf_counter()
    sim_model._is_careful("You have no access. " + piece * 3000)
    sim_model._about({"name": "order", "description": piece * 3000, "input_schema": {}})
    if time.perf_counter() - began > 1:
        bad("sim_model", f"takes {time.perf_counter() - began:.0f} seconds to read {piece!r} 3000 times")

def check_exercise(folder):
    """Everything about one coding task. Runs in its own process, and returns what it counted."""
    totals.clear()
    totals["exercises"] += 1
    where = f"{folder.parent.parent.name}/{folder.name}"
    starter, solution, tests = ((folder / f"{n}.py").read_text() for n in ("starter", "solution", "tests"))
    done = results(solution, tests)
    if not done:
        bad(where, "no tests found")
    for r in done:
        if not r["ok"]:
            bad(where, f"solution fails {r['name']}: {r['message']}")
    for name in ("starter", "guided"):
        try:
            compile((folder / f"{name}.py").read_text() if (folder / f"{name}.py").exists() else "", name, "exec")
        except SyntaxError as exc:
            bad(where, f"{name}.py line {exc.lineno}: {exc.msg}")
    first = results(starter, tests)
    for r in first:
        if "Format specifier" in (r["message"] or ""):
            bad(where, f"{r['name']}: braces in the test's message must be doubled")
    if all(r["ok"] for r in first):
        bad(where, "the unfinished starter passes")
    run = json.loads(harness.run_code(solution))
    if run["error"]:
        bad(where, f"running the solution raises {run['error']}")
    guided = folder / "guided.py"
    if guided.exists():
        totals["helped"] += 1
        code = guided.read_text()
        if "___" not in code:
            bad(where, "the partly written version has no blanks")
        elif all(r["ok"] for r in results(code, tests)):
            bad(where, "the partly written version already passes")
        done = fill(code, solution)
        if done is None:
            bad(where, "the partly written version differs from the solution outside its blanks")
        for r in results(done, tests) if done else []:
            if not r["ok"]:
                bad(where, f"with its blanks filled, the partly written version fails {r['name']}: {r['message']}")
    path = folder / "accepted.json"
    for m in json.loads(path.read_text()) if path.exists() else []:
        totals["accepted"] += 1
        if solution.count(m["find"]) < 1:
            bad(where, f"accepted answer '{m['name']}' does not match the solution")
        for r in results(solution.replace(m["find"], m["replace"]), tests):
            if not r["ok"]:
                bad(where, f"a right answer is refused ({m['name']}) by {r['name']}: {r['message']}")
    # Small steps: someone who has done the first n of them must pass the tests of these n.
    path = folder / "steps.json"
    if path.exists():
        page = next(s for s in read_yaml(folder.parent.parent / "projects.yaml")["steps"] if s.get("id") == folder.name)
        undo = json.loads(path.read_text())
        for n in range(1, len(page["milestones"])):
            code = solution
            for u in undo:
                if u["step"] > n:
                    if u["find"] not in code:
                        bad(where, f"steps.json: {u['find']!r} is not in the solution")
                    code = code.replace(u["find"], u["replace"])
            due = {t for m in page["milestones"][:n] for t in m["tests"]}
            got = results(code, tests)
            for r in got:
                if r["name"] in due and not r["ok"]:
                    bad(where, f"after small step {n}, {r['name']} fails: {r['message']}")
            if not any(not r["ok"] for r in got if r["name"] in page["milestones"][n]["tests"]):
                bad(where, f"small step {n + 1} is done before anyone has worked on it")
    path = folder / "mutants.json"
    for m in json.loads(path.read_text()) if path.exists() else []:
        totals["mutants"] += 1
        if solution.count(m["find"]) < 1:
            bad(where, f"mutant '{m['name']}' does not match the solution")
            continue
        got = results(solution.replace(m["find"], m["replace"]), tests)
        if all(r["ok"] for r in got):
            bad(where, f"tests miss the mistake: {m['name']}")
        for r in got:
            if re.match(r"(KeyError|JSONDecodeError|IndexError)\b", r["message"] or "") and "line" not in r["message"].split(":")[0]:
                bad(where, f"{r['name']} gives a learner no help with '{m['name']}': {r['message']}")
    return dict(totals)


exercises = files("exercises/*")
with multiprocessing.Pool(min(os.cpu_count() or 1, 4)) as pool:
    for part in pool.imap_unordered(check_exercise, exercises):
        totals.update(part)

for path in files("reviews.yaml"):
    for skill in read_yaml(path):
        items = skill["items"]
        totals["reviews"] += len(items)
        levels = collections.Counter(i["level"] for i in items)
        for level, least in {"recall": 8, "diagnose": 2, "code": 1, "design": 4}.items():
            if levels[level] < least:
                bad(skill["id"], f"needs {least} {level} items, so that a miss brings new ones, and has {levels[level]}")
        if len({i["id"] for i in items}) < len(items):
            bad(skill["id"], "two items share an id")
        for i in items:
            if i["level"] == "code":
                if not (path.parent / "exercises" / i["id"] / "tests.py").exists():
                    bad(i["id"], "has no exercise folder")
            elif not (0 <= i["answer"] < len(i["options"]) and i.get("why")):
                bad(i["id"], "needs a valid answer and a reason")


def questions(value):
    """Every multiple-choice question in a file."""
    for v in value if isinstance(value, list) else value.values() if isinstance(value, dict) else []:
        yield from questions(v)
    if isinstance(value, dict) and "options" in value:
        yield value


for lesson in folders:
    groups = {f.name: list(questions(read_yaml(f))) for f in lesson.glob("*.yaml")}
    groups["all"] = [q for g in groups.values() for q in g]
    for level in ("recall", "diagnose", "design"):
        groups[f"{level} reviews"] = [q for q in groups["reviews.yaml"] if q.get("level") == level]
    for name, group in groups.items():
        # Picking by length should do no better than guessing. In a small group, chance alone moves the share further.
        ranks = collections.Counter()
        for q in group:
            size = [len(o.replace("`", "")) for o in q["options"]]
            longer = sum(n > size[q["answer"]] for n in size)
            ranks["longest" if longer == 0 else "shortest" if longer == len(size) - 1 else "middle"] += 1
        low, high = (0.25, 0.42) if len(group) >= 60 else (0.15, 0.5)
        for rank in ("longest", "middle", "shortest"):
            if len(group) >= 8 and not low <= ranks[rank] / len(group) <= high:
                bad(f"{lesson.name}/{name}", f"the right option is the {rank} in {ranks[rank]} of {len(group)} questions")

for path in files("extra.yaml"):
    skills = [k["id"] for k in read_yaml(path.parent / "reviews.yaml")]
    if [k["skill"] for k in read_yaml(path)] != skills:
        bad(path.parent.name, "extra.yaml must cover the same skills as reviews.yaml, in the same order")
    for k in read_yaml(path):
        totals["extras"] += len(k["again"]) + len(k["understand"])
        if any(skills.index(n) >= skills.index(k["skill"]) for n in k["needs"]):
            bad(k["skill"], "can only need earlier skills")
        if [s["kind"] for s in k["again"]].count("quiz") < 2 or k["again"][0]["kind"] != "read":
            bad(k["skill"], "needs a second explanation and two new questions")
        if [s["kind"] for s in k["understand"]].count("quiz") < 2 or k["understand"][-1]["kind"] != "code":
            bad(k["skill"], "needs two code-reading questions and a change to make")
        for s in k["again"] + k["understand"]:
            if s["kind"] == "quiz" and not (0 <= s["answer"] < len(s["options"]) and s.get("why")):
                bad(s["id"], "needs a valid answer and a reason")

# A score on examples that the model learned from proves nothing, so the two lists of a project must not share one.
for name, learned, unseen in (("replies", "SENT", "NEWER"), ("tickets", "PRACTICE", "UNSEEN"), ("feedback", "PRACTICE", "UNSEEN")):
    lists = [{str(x if isinstance(x, str) else x[0]).lower() for x in getattr(__import__(name), which)} for which in (learned, unseen)]
    for text in lists[0] & lists[1]:
        bad(name, f"{text!r} is in the list to learn from and in the list to test with")

for path in files("evaluation.yaml"):
    skills, evaluation = [k["id"] for k in read_yaml(path.parent / "reviews.yaml")], read_yaml(path)
    if sorted(evaluation["practise"]) != ["build", "debug", "explain", *(["privacy"] if "privacy" in evaluation["practise"] else [])] or not set(evaluation["practise"].values()) <= set(skills):
        bad(path.parent.name, "the evaluation must name a skill to practise for each part and for privacy")
    for version in evaluation["versions"]:
        own = version.get("practise", {})
        if not set(own) <= set(evaluation["practise"]) or not set(own.values()) <= set(skills):
            bad(f"{path.parent.name}/{version['id']}", "names a part or a skill to practise that doesn't exist")
        if not all(q.get("topic") and q.get("skill") in skills for q in version["quiz"]):
            bad(f"{path.parent.name}/{version['id']}", "each question needs a topic and a skill")

for path in files("*.yaml"):
    part = read_yaml(path)
    if isinstance(part, dict) and "steps" in part:
        for i, step in enumerate(part["steps"]):
            if step["kind"] == "code" and ("partly written version" in step["body"]) != bool(step.get("fillFirst")):
                bad(step["id"], "a task that recommends the partly written version must offer it from the start (fillFirst), and the other way round")
            if "after" in step and step["after"] not in [x.get("id") for x in part["steps"][:i] if x["kind"] == "code"]:
                bad(step["id"], "must come after a task on the same page")

for path in files("projects.yaml"):
    projects = {s["id"]: s for s in read_yaml(path)["steps"] if s["kind"] == "code"}
    for name, project in projects.items():
        if "milestones" in project:
            tests = re.findall(r"^def (test_\w+)", (path.parent / "exercises" / name / "tests.py").read_text(), re.M)
            if sorted(t for m in project["milestones"] for t in m["tests"]) != sorted(tests):
                bad(name, "each test must belong to exactly one small step")
        if "replaces" in project:
            same = [[len(m["tests"]) for m in projects[p]["milestones"]] for p in (name, project["replaces"])]
            if same[0] != same[1]:
                bad(name, "a replacement project must ask for the same things")

print("{exercises} exercises, {mutants} deliberate mistakes, {accepted} right answers in other words, {helped} partly written versions, {reviews} review items, {extras} extra steps, {problems} problems".format_map(totals))
sys.exit(bool(totals["problems"]))
