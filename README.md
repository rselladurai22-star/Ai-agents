# Agentic AI Engineer course

A course website for software developers who want to build, debug and evaluate agentic AI systems.

**Ready now:** F1, *Understanding AI*, the first of 18 lessons in the foundation track; *How AI models work*, a short tour in which learners build a tiny language model; and Lesson 1, *Turn a language model into a tool-using application*. All come with spaced reviews that bring each skill back after 1, 3, 7, 14 and 30 days, and extra help that depends on what went wrong. The full plan is in [docs/PLAN.md](docs/PLAN.md).

## Run it

You need Node.js 22 or later.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. No API key is needed: the models in the lessons are small or simulated, and learners' Python runs in their own browser.

## Where things are

| Path | Contents |
|---|---|
| `content/course.yaml` | Stage and lesson titles |
| `content/lessons/00/`, `01/`, `101/` | One folder for each lesson. 00 is the short tour, and 101 onwards are F1 onwards. The number is saved with a learner's results, so it never changes. `courseOrder` in `lib/status.ts` puts them in order |
| `content/lessons/*/*.yaml` | Explanations, questions, briefs, hints and the evaluation |
| `content/lessons/*/reviews.yaml` | Review questions for each skill, all in situations the lesson does not use |
| `content/lessons/*/extra.yaml` | For each skill: a second explanation, new questions, and working code to read and change. Offered only when needed |
| `content/lessons/*/exercises/` | One folder per coding task: `starter.py`, `solution.py`, `tests.py`, sometimes `guided.py` (the solution with `___` blanks), `mutants.json` (mistakes that the tests must catch) and `accepted.json` (right answers in other words, which must pass) |
| `components/demos/lessons/`, `lib/demos/` | The things to try, one file for each lesson, and the numbers behind them |
| `theme/` | The whole look. To change colours, fonts or corners, edit `theme/tokens.css` only. See [theme/README.md](theme/README.md) |
| `docs/AUTHORING.md`, `docs/BRIEFS.md` | How a lesson is written, and what each one covers |
| `content/support/` | The simulated model, the pretend business systems and the test harness |
| `lib/learning.ts` | The rules for reviews and skill status |
| `lib/adapt.ts` | The rules that choose what to suggest when something goes wrong |
| `lib/scoring.ts` | How the evaluation is scored |
| `lib/stored.ts`, `lib/valid.ts` | What the browser keeps, how two tabs are combined, and which data is accepted |
| `lib/server/`, `app/api/` | The database, accounts and saving. The tables are in `lib/server/db.ts` |
| `components/`, `lib/`, `app/` | The rest of the website |
| `lib/generated/`, `public/reviews/`, `public/python/` | Written by `npm run dev` and `npm run build` from the content, and not kept in Git. Restart `npm run dev` after adding a lesson or a skill |

**Step ids are permanent.** Learners' results are stored under a step's `id`. Never change or reuse one after release.

## Accounts and data

Everything a learner does is saved in a database, from the first click and without signing in: every answer, every run and check with the code as it was, evaluation answers, review results and unfinished work. A copy in the browser keeps the site working offline. The one exception: someone who is signed in needs a connection to submit an evaluation and to see its result, so that two devices can't each submit their own. Choosing a name and password lets the learner reach the same work from another device. The Account page has a link that downloads it all.

The database is created the first time it is needed, in the `.data` folder, with nothing to install. Back that folder up while the site is stopped. After you restore an older copy, each browser notices that newer answers and code are missing and sends its own copy again. Someone whose account is newer than the copy can create it again on the Account page, with the work in their browser. The history of runs and checks since the backup is lost, because browsers don't keep it. To use a PostgreSQL server instead, set `DATABASE_URL` before you start the site. Do that for any host that does not keep files between restarts. Tables are created on first use.

There is no reset by email. To give someone a new password (stop the site first if it uses `.data`):

```bash
npm run reset-password -- their-name
```

Serve the site over https when it is not on your own computer, because passwords are sent to it.

## Check it

```bash
npm test
```

Simulates learners over several weeks and checks that the right review comes back on the right day, and that each kind of difficulty leads to the right help. It also tests the evaluation's pass rules, accounts and storage.

```bash
npm run check:content
```

Add `-- 102 103` to check only these lessons.

Runs every exercise with Python 3: solutions must pass, starters must fail, and each deliberate mistake in `mutants.json` must be caught, while right answers in other words must pass. The right option may not be the longest, the shortest or the one in between too often, in any file or review level. Options are shown in a mixed order (`lib/order.ts`), and a unit test checks that the right ones are spread evenly. Where a project has `steps.json`, a solution that is built up to each small step must pass the tests of the steps so far. Partly written versions must have blanks, and a replacement project must ask for the same things as the original.

```bash
npm run check:browser
```

Works through all three lessons in a real browser. Three of the learners it plays each complete one whole lesson, pass its evaluation, return the next day for reviews, and get everything back from the database after the browser's copy is erased. Another gets stuck in every way the plan describes. It needs Playwright, and the built site running (`npm run build`, then `npm start`).

`check:browser` is the full check, in Chromium. `JOURNEYS=pages LESSONS=102` in front of it does only a part. `check:engines` runs the main path in Firefox, and in WebKit, which is the engine of Safari but not Safari itself. It found a fault that stopped Firefox from saving, so run it after every change to saving or the editor. It needs a driver: `geckodriver` for Firefox, or the package `webkit2gtk-driver` on Debian or Ubuntu.

```bash
ENGINE=firefox DRIVER=geckodriver npm run check:engines
```

```bash
ENGINE=webkit DRIVER=/usr/bin/WebKitWebDriver xvfb-run -a npm run check:engines
```

## The public site

`render.yaml` describes the site on Render: a free web service and a free PostgreSQL database that only the site can reach. A push doesn't change the public site; start a deploy in Render's dashboard. The free service sleeps after 15 idle minutes, and waking it takes about a minute. **The free database expires after 30 days and is deleted 14 days later, with everyone's work, unless it is moved to a paid plan.** It has no backups.

`npm run reset-password` can't be used there as it stands. It must reach the database, which accepts only the site, and a free service has no shell to run it in. Allowing your own IP address in the database's settings on Render, and running the command with `DATABASE_URL` set to the external address with `?sslmode=require` at the end, should work, but **has not been tried**. Remove the address afterwards.

## Known limits

- Anyone who can open the site can create an account. There is no invitation, email check or limit on new accounts.
- Without an account, a learner is recognised by a cookie. If they clear it as well as the site's data, only the database still has their work, and they can't reach it.
- Tests and solutions are sent to the browser, so a determined learner can read them. That is fine for self-study, but not for certificates.
- Exercise tests can't understand every sentence. For error results they check exact fields, and that an outage has its own sentence, but not what a sentence says. The task tells the learner so. In `s1-break` and `s2-break` of Lesson 1 the learner writes instructions and a tool description. The simulated model can't read their meaning, so it follows exact rules, which the task states: one sentence word for word in `s1-break`, and in `s2-build` and `s2-break` the words of the description count, up to `Not for`. Anything else the learner writes there is not checked, good or bad. Known cases are kept in `accepted.json` and `mutants.json`.
- Learners mark their own written explanations against a rubric.
- Suggestions follow fixed rules (`lib/adapt.ts`). Their starting values, such as offering help after two failed checks, still need tuning with real learners.
