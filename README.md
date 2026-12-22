# Agentic AI Engineer course

A course website for software developers who want to build, debug and evaluate agentic AI systems.

**Ready now:** Lesson 1, *Turn a language model into a tool-using application*. The full plan is in [docs/PLAN.md](docs/PLAN.md).

## Run it

You need Node.js 22 or later.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. No API key is needed: the model in Lesson 1 is simulated, and learners' Python runs in their own browser.

## Where things are

| Path | Contents |
|---|---|
| `content/course.yaml` | Stage and lesson titles |
| `content/lessons/01/*.yaml` | Explanations, questions, briefs, hints and the evaluation |
| `content/lessons/01/exercises/` | One folder per coding task: `starter.py`, `solution.py`, `tests.py` and sometimes `mutants.json` |
| `content/support/` | The simulated model, the pretend business systems and the test harness |
| `components/`, `lib/`, `app/` | The website |

## Check it

```bash
npm run check:content
```

Runs every exercise with Python 3: solutions must pass, starters must fail, and each deliberate mistake in `mutants.json` must be caught.

```bash
npm run check:browser
```

Works through the lesson in a real browser. It needs Playwright, and the built site running (`npm run build`, then `npm start`).

## Known limits

- Progress is saved in one browser. There are no accounts yet.
- Tests and solutions are sent to the browser, so a determined learner can read them. That is fine for self-study, but not for certificates.
- Learners mark their own written explanations against a rubric.
- Spaced reviews and adaptive exercises are later steps in the plan.
