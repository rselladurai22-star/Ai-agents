# How to write a lesson

For everyone who writes lessons, person or agent. The briefs for the lessons that are being written are in [BRIEFS.md](BRIEFS.md). `content/lessons/101/` (F1) and `content/lessons/01/` (Lesson 1) are the models to copy for structure, depth and tone. Read both completely before you write, including the exercise folders.

## 1. Who you write for

A working software developer who has just joined a team that builds AI agents, as a **trainee**. They know Python, Git, APIs, SQL and tests. They don't know AI. They are clever, short of time, a bit afraid of the maths, and tired of courses that only talk.

Before writing a section, answer these for yourself, and let the answers shape it:

- **What ticket would put this on my desk?** Open the lesson, and each section, with a real situation at work: a complaint, a bill, a log, a pull request. Never with a definition.
- **What would I wrongly believe first?** That is the first question (`predict`) of the section, and one wrong option must be that belief.
- **Where would I get stuck at eleven at night, alone?** Say it there, in the text or the task, before it happens. Never only in a hint.
- **What would I do differently at work tomorrow?** If a section has no answer, rewrite it.
- **What would my team lead ask me about this?** That is the `explain` step.

## 2. How the text reads

- Easy English. Short sentences. One idea in a paragraph. A new word is explained where it first appears, in bold, with an example. The reader may not be a native speaker.
- Everyday picture first, then a small example with **real numbers that the reader can check by hand**, then code, then the general rule.
- Show the real data at every step: the request, the list, the scores. Not only a diagram.
- Say what something costs, when not to use it, and what people do instead.
- If something is simplified or simulated, say so in one sentence.
- Never use filler ("In today's world", "Let's dive in"), exclamation marks, jokes that need a culture, or dashes as a habit. Don't announce what comes next. No emojis.
- British spelling. "isn't", "don't" are welcome. Use "they" for people.
- Facts about real products, prices, model limits and APIs change. Prefer facts that last. Check every other one in the official documentation, and write "at the time of writing (December 2026)". Never invent a number, a study or a quote. No model names unless the lesson needs them.
- Only real names of tools and formats. Companies, people and data in the examples are made up.

## 3. The parts of a lesson

Files are in `content/lessons/<number>/`. The number is 102 for F2, up to 118 for F18, and 02 to 08 for Lessons 2 to 8.

| File | What is in it |
|---|---|
| `lesson.yaml` | number, title (exactly as in `content/course.yaml`), intro (what one needs to know first), outcome, skills ("By the end you can ..."), parts |
| `1-….yaml` … | The sections. Each belongs to one skill |
| `practice.yaml` | 10 to 15 mixed questions and tasks. At least two go back to an earlier lesson. At least three coding tasks |
| `debug.yaml` | 3 broken programs with a complaint and evidence (log, output, table), and no hint about which part failed. Each: a question about the cause and the fix. A question that gives the answer away comes `after` the task |
| `projects.yaml` | A guided project A with starter code, project B alone with requirements only, project C, which replaces B in another field with the same demands |
| `evaluation.yaml` | Two versions, A and B: a build, a debug with its cause, two explanations, five questions. New situations. 60 minutes |
| `reviews.yaml` | For each skill at least 8 recall, 2 diagnose, 1 code and 4 design items, all in situations that the lesson doesn't use |
| `extra.yaml` | For each skill a second explanation from another side, new questions, and working code to read and change |
| `exercises/<id>/` | `starter.py`, `solution.py`, `tests.py`, `mutants.json`, sometimes `guided.py`, `accepted.json`, and for projects B and C `steps.json` |

A section takes 45 to 60 minutes and has this rhythm. Doing is at least 70% of the time.

1. `predict` ("Start with a guess"): a real situation, one question, a surprising answer.
2. `read`: an everyday picture, then the smallest real example.
3. `try`, where moving something teaches more than reading. At least two in each lesson of the foundation track, at least one in the others.
4. `read`: how it works, with the actual numbers. Often a calculation to follow by hand, checked by a `quiz`.
5. `code` "Build it": the learner builds the mechanism by hand, before any library. Offer the partly written version first if it is new to them (`fillFirst`, and the text must say "partly written version").
6. `code` "Break it": it fails in a realistic way. They read the evidence and repair it.
7. `read`, `deeper: true`: optional detail for the curious. Optional.
8. two or three `quiz` steps, then `code` "On your own", then `explain` "In your own words".

A lesson covers at least five realistic failures with symptom, cause and fix, measures something, and compares at least two ways, with when not to use each.

### Things to try (`kind: try`)

Write them in `components/demos/lessons/<folder>.tsx`, which exports `DEMOS`, with the numbers and logic in `lib/demos/<folder>.ts`. YAML names one with `demo: name`. No registration is needed. Rules:

- Use the pieces in `components/demos/parts.tsx` and the class names already in use in `00.tsx` and `101.tsx`. **No colours, sizes or styles of your own**, and no change to any CSS file: the look belongs to the theme. SVG gets its colours from the existing classes.
- It works with the keyboard, on a phone 320 pixels wide, and with a screen reader: labels, `aria-live="polite"` for the result, a text alternative for each picture.
- It uses the same examples and numbers as the text and the Python files. Add a test to `tests/demos/<folder>.test.ts` that compares them (see `tests/demos.test.ts`).
- Don't rely on randomness that nobody can repeat.

### Support files

Data and helpers that an exercise imports are in `content/support/<name>.py`. A new file needs no registration. Choose a plain name from its world, such as `bakery.py`; check that it doesn't exist. Never change an existing file there: published exercises depend on it. If the simulated model in `sim_model.py` can't do what the lesson needs, write your own small one in a new file. Give it a list called `TRACE` with the same entries, and its conversation is shown on the page. Only Python's standard library is available, and there is no network. Everything runs in a browser: keep each task under a second.

Learners must be able to see data that they need: show it in the task's text or let the starter print it.

## 4. Exercises: what went wrong before

F1 needed six retests, nearly always because of these. Check each one for every exercise.

1. **The tests ask only for what the task says.** Every rule that a test needs (ties, order, rounding, empty input, upper case, "at the line or above it", the exact keys of a result) is in the task's text. Never only in a hint, a comment of the starter or the solution.
2. **The tests accept every right answer.** Different but correct code passes: a tuple instead of a list, another loop, other wording. Compare decimals with a tolerance. Text checks ignore capitals. If tests replace a function, or call the learner's one, use the parameter names of the starter, and accept named arguments.
3. **The tests refuse wrong answers.** Write the wrong programs a learner would really write, and a few that cheat (return the example's result, count only, ignore a parameter, use the default instead of the argument, always answer the same), and put them in `mutants.json`. Use other data in the tests than in the task, so that nothing can be hard-coded. Test defaults, ties, order, empty input and limits.
4. **A project's tests check that the parts work together**: that the later step really uses the earlier one's result.
5. **A failed test helps.** Its name is a sentence that says what should be true. Its message says what was called, what came back and what was expected. Never a bare KeyError.
6. **The starter runs without an error**, prints something sensible or nothing, and fails at least one test.
7. **The solution follows its own task**, and is what a good colleague would write.
8. **Someone who does the small steps of a project in order passes the tests of each step.** That is what `steps.json` checks.
9. **Answer keys are true in general**, not only with good will. Exactly one option can be defended. The "why" explains the right one and the tempting wrong one.
10. **The right option isn't the longest.** Lengths are checked: in each file and review level the right one must be the longest, the shortest and in between about equally often. Vary the position too.
11. **Never put the answer to a later question in an earlier text word for word**, nor the solution of a task in its own text.
12. **Numbers in the text are the numbers the code prints.** Run it and copy them.

Ids are stored with a learner's results for good. They are unique in the lesson. Follow the pattern of F1 (`s1-p`, `s1-build`, `d-…`, `p-…`, `project-a`, `eval-a-build`, `again-…`, `read-…`, `x-…`, `r-…-1`).

## 5. Check it

```bash
npm run -s check:content -- 102
```

must end with `0 problems`. Then be the trainee: go through the lesson from the first line with only what the text has told you, solve each task from its text alone in a scratch folder before you look at the solution, and repair whatever you had to guess.

Write `lesson.yaml` last: the site takes a folder with this file as a lesson that is ready. After it, `npx tsc --noEmit` and `npm test` must pass too.

A lesson is finished only when its review in `docs/reviews/` says PASS.
