---
name: review-lesson
description: Run the course's fixed four-round review of a lesson with four independent reviewers (business analyst, product owner, architect, QA) and a QA lead who gives the verdict. Use before any lesson is called finished, after large changes to a finished lesson, and whenever the user asks for a review of course content.
---
# Review a lesson

The argument is the lesson number, or up to three of them, which one team then reviews together with a report and a verdict for each. The team and its rounds are fixed. Don't shorten or skip any. The person who asked for this review has agreed to a workflow with about 14 agents in total.

1. **Automatic checks first.** Run `npm run typecheck`, `npm test`, `npm run check:content`, then `npm run build`, `npm run check:browser` (Chromium) and `npm run check:engines` (Firefox and WebKit) against the built site. How to get the drivers is in the README. If one can't run, say so in the report. Fix failures. Reviewers' time is for what these can't see. Commit, so that there is a clean starting point, and note the commit.
2. **Rounds 1 to 3, the audit.** Run the workflow `review-lesson` (`.claude/workflows/review-lesson.js`) with `{ "mode": "audit", "lesson": N, "scratch": "<absolute scratch folder>", "date": "<today>" }`. For several lessons, give `"lessons": [N, M]` instead of `"lesson"`. Change nothing in the repository while it runs. If others are still writing in it, let the reviewers work in a built copy of the commit, name its folder in `"note"`, and copy the reports back.
3. **Fix.** Fix every critical and major defect in `docs/reviews/lesson-NN.md`, and the minor ones unless there is a reason not to. Write that reason in the report. Where possible, add an automatic check that would have caught the defect. When a test misjudged a sentence, add that sentence to the exercise's `accepted.json` or `mutants.json` before changing the test. Take one out only when the test stops judging that wording at all. Prefer exact fields to judging sentences. Run step 1 again and commit.
4. **Round 4, the retest.** Run the workflow with `"mode": "retest"` and `"base"` set to the commit from step 1. If the verdict isn't PASS, fix and repeat this step.
5. **Report** the verdict, what was found and fixed, and anything not tested. Never call a lesson finished without a PASS. You wrote the fixes, so you don't decide that they work.
