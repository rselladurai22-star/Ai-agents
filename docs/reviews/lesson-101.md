# F1 review: Understanding AI

**Verdict: PASS.** 2026-12-25, after round 4 on the new design, on commit 31be693. Open now: 0 critical, 0 major and 11 minor defects, all of them new and described under [Review of the new design](#round-4-review-of-the-new-design). All 69 earlier defects are fixed. The user's complaint about readability is answered. Not tested: Safari itself, real phones, a screen reader, a PostgreSQL server, and the public site on Render. F1 is lesson 101 in the code.

**After the review of the new design:** the author fixed all 11 minor defects and added the journey `design` to the browser check. With the five faults of QA-D7 in a copy, 8 of its checks fail. The reviewers haven't retested these fixes.

## Summary of the audit (rounds 1 to 3)

This describes commit 3a85081. The status of each defect below is that of the latest review.

- **What fails:** a learner who asks for small steps in Project B or C gets stuck at step 2 (QA-R3-1). The tests of the evaluation and of all three projects accept wrong programs (QA-1, QA-4). One answer key in the extra practice isn't generally true (BA-1). One task refuses a right solution (QA-11).
- **What works:** all 66 steps of F1 can be completed, the evaluation can be passed, and reviews are due the next day. The content adds up to 625 minutes, about the 10 hours that were agreed. Nobody has timed a beginner.
- **Existing learners keep their work.** In every case that was tried, all results were stored and shown. The new order works, but Today and one button don't fit people who had finished later lessons (PO-1, PO-R3-2).
- **The six fixes in commit 03e579c:** no new fault. Together the reviewers read all of them, ran their checks, and undid five of the fixes in a copy to see checks fail.
- **Pattern in the minor defects:** some reference solutions and hints contradict their own task (AR-5 to AR-10).

### The open question about evaluationsOnTwoDevices

**It is a weakness of the check and not lost work.** A sync that fails, one that takes 17 seconds, and one that arrives just before the click each give the reported picture: no "already open" text and no Submit button. In all three, "Go on with the other evaluation" appears and works. A busy machine makes the first two more likely. The unchanged journey passed four times out of four when I ran it four times at once beside Firefox, at a load of 5.

What happened in the failed run can't be proven, because its page text wasn't kept. The search found two small faults in the site: AR-1 (a second evaluation can start, but then Submit is there, so it doesn't explain the report) and AR-2 (an old message stays).

### How the lead checked

I reproduced every major finding and every new one, and read the source behind the rest. I used my own scripts, the site on port 4105 with a new database, and copies outside the repository. I also ran the five browser journeys that QA hadn't run, the unit tests (133 of 133) and the Firefox check (59 of 59).

For QA-15 and the part of QA-16 that needs changed code, I searched the checks and relied on the reviewers' runs in changed copies.

## Defects from rounds 1 to 3

"Also" names the findings that were merged.

### Major (5)

#### QA-R3-1: In Projects B and C, small step 2 can't be finished by following it

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/projects.yaml (milestones of project-b and project-c); content/lessons/101/exercises/project-b/tests.py and project-c/tests.py (`_decide`, `test_limit`)
- **Steps:** Project B, "I don't know where to begin". Write `learn`, then `decide` "with only the limits", as step 2 says. Press Check.
- **Expected:** "A step is done when its tests pass." Step 2 is marked Done and step 3 opens.
- **Actual:** Step 2 stays open: "decide must return action, by and why. Got: None". Without a `why`, steps 2, 3 and 4 fail too, although the reason is the subject of step 5. Project C fails in the same way.
- **Cause:** `test_limit` also tests a reading exactly at the limit, which needs a later step. One strict helper asks for all three keys everywhere.
- **Proposed fix:** Move the case "exactly at the limit" to a test of step 3. Ask for `why` only in `test_why`. Add a check that a solution built up to step n passes the tests of steps 1 to n.

#### QA-1: A report that ignores the true answers gets 100% for Build in the evaluation, versions A and B

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/eval-a-build/tests.py and eval-b-build/tests.py (`test_report`)
- **Steps:** Submit the reference solution with one change in `report`: every example counts as truly good (`"keep"`) or safe (`"safe"`).
- **Expected:** `right` is the share of correct decisions, so a report that never looks at the truth fails.
- **Actual:** All 7 tests pass in both versions. In the browser, version A showed "Build 40% 100% Nothing needed".
- **Cause:** On the only example set, the right and the wrong report both give 2/3.
- **Proposed fix:** Use examples where the two results differ, in both versions, and add the mistake to mutants.json.

#### QA-4: Projects A, B and C pass without some of what they ask for

**Severity:** major. **Status:** fixed. All the versions below now fail. Similar gaps were found later: QA-R4-1, QA-R5-1, BA-R5-1, BA-R5-2, QA-R5-3, QA-R6-1, QA-R6-2, BA-R6-1, AR-R6-1, BA-R7-1, BA-R7-3, QA-R7-1, QA-R8-1, BA-R8-1, AR-R8-1, BA-R9-1 and QA-R9-1 (all fixed).

- **Where:** content/lessons/101/exercises/project-a, project-b and project-c (tests.py, mutants.json)
- **Steps:** B and C: let the last of equally good lines win (`<=`), and always add the repair when a person is asked. A, one at a time: `score` ignores which topic it was, `draft` ignores `tries`, `handle` ignores `rules`.
- **Expected:** These versions fail. The tie rule and "add a repair if it really would have broken down" are written requirements. The three points of A are in its starter.
- **Actual:** B and C: 13 of 13 tests pass, also with both faults together (seen in the browser for B). A: 12 of 12 each time.
- **Cause:** No test has a tie, a healthy machine that goes to a person, a wrong topic, or other rules or tries.
- **Proposed fix:** Add one test for each, and the same mistakes to mutants.json.

#### BA-1: The answer key of again-layers-2 isn't generally true

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/extra.yaml, again-layers-2
- **Steps:** Read the question about judge 2, who always raises the same card. Train one neuron whose second input is always 1.
- **Expected:** The marked answer is always true, and the others are false.
- **Actual:** The key says that the head of the jury pays less attention to judge 2. In my runs from 0.3, the weight went to 4.0, 2.15, 0.15, 0.0, -1.85 or -4.0, depending on the wanted values. The option marked wrong, "more and more importance", can happen.
- **Cause:** "Carries no information" was taken to mean "gets a small weight". A constant input acts like a bias.
- **Proposed fix:** Ask what the head of the jury can learn about a cake from this card: nothing, because it is the same for every cake. Correct the explanation. Keep the id and the option positions.

#### QA-11: s1-break refuses a right solution, with a message that isn't true

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s1-break/tests.py (`test_simple`)
- **Steps:** Repair `reply`, and also move the two more exact rules to the top of `RULES`. Press Check.
- **Expected:** Every message gets the right answer, so it passes.
- **Actual:** 5 of 6 tests pass: "A message with only 'cancel' or only 'open' must get the general answer." It did get the general answer.
- **Cause:** The test takes the expected text from the learner's own list by position: `m.RULES[0][1]`.
- **Proposed fix:** Compare with a text written in the test, and add this version to accepted.json.

### Minor (33)

#### AR-1: Starting an evaluation can miss one that another device has just saved (also BA-2, PO-2, QA-5)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, `start()`; lib/sync.ts, `syncNow()` and `connected()`
- **Steps:** Sign in on two devices. While a sync of A has been answered by the server but hasn't arrived, start the evaluation on B. Then press Start on A.
- **Expected:** A carries on with B's evaluation and says that it was already open.
- **Actual:** A opens a second evaluation. Both devices say "You started this evaluation twice", and two clocks run. No answers are lost.
- **Cause:** `start()` joins a sync that is already running. `connected()` waits for it and asks again, for exactly this reason. Older than F1.
- **Proposed fix:** Wait for the running sync and then make a new one, as `connected()` does. Add a browser check that holds back one answer.

#### AR-2: The evaluation page keeps saying that the database can't be reached after it is connected again

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, `blocked`
- **Steps:** A shows its result. B starts the other version. A presses Start while one sync request fails or takes 17 seconds. Wait.
- **Expected:** The message goes away when saving works again.
- **Actual:** 36 seconds later the page says both "The database can't be reached" and "Your other evaluation is still open", while the header no longer says "not synced".
- **Cause:** `blocked` is set once and cleared only by the next Start.
- **Proposed fix:** Clear it when the status becomes `saved`, as is done for `offline`.

#### AR-3: The browser check evaluationsOnTwoDevices fails on a slow or failed request (the open question) (also QA-6)

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, near line 673
- **Steps:** Repeat the steps of the journey, and let A's sync fail, take 17 seconds, or bring B's evaluation just before the click.
- **Expected:** The check passes, or says what happened.
- **Actual:** All three give the reported picture: no "already open" text and no Submit button for 36 seconds. "Go on with the other evaluation" is there and works.
- **Cause:** The check waits 8 seconds, but a request may take 15 and is repeated after 20. The check knows only one of the possible pages.
- **Proposed fix:** Wait longer than a request may take, accept "Go on with the other evaluation" as a right way, and print the page when it fails.

#### PO-1: Today says that every lesson is finished to learners who haven't opened F1 (also BA-3, AR-11)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Today.tsx, last branch; lib/status.ts, `currentLesson()`
- **Steps:** Open /today with finished work for Lesson 1, or for the short tour and Lesson 1.
- **Expected:** A true sentence, and a way to F1. Not sending these learners back is intended.
- **Actual:** "You have finished every lesson that is ready". Progress says "F1: Understanding AI. Not started."
- **Cause:** "Nothing to suggest" is read as "everything is finished".
- **Proposed fix:** If an untouched lesson remains, name it as new and optional, with a link. Test both cases.

#### PO-R3-2: After F1, the main button sends existing learners to the short tour that they have finished

**Severity:** minor. **Status:** fixed.

- **Where:** components/Overview.tsx, components/Evaluation.tsx, lib/course.ts `lessonAfter`
- **Steps:** Load finished work for the short tour and F1, and then also Lesson 1. Open /lessons/101 and its evaluation.
- **Expected:** The next lesson that isn't finished, or Today if there is none.
- **Actual:** "Go on to the short tour" in all four cases. Today correctly suggests Lesson 1 to the first learner.
- **Cause:** The target depends only on the order of the course.
- **Proposed fix:** Choose the first later lesson that isn't finished, or else "Back to Today". Add a test.

#### AR-R3-1: The help in Projects B and C can send a learner to a skill that the project doesn't use (also QA-R3-2)

**Severity:** minor. **Status:** fixed.

- **Where:** components/ProjectHelp.tsx
- **Steps:** Answer the check questions of Sections 1, 2 and 6 correctly and those of Section 3 wrongly. Fail Project B three times and read the help.
- **Expected:** One of the ideas that the project lists: rules, examples or choosing.
- **Actual:** "Opens extra practice on 'What layers add', your weakest skill here." Pump watch has no network.
- **Cause:** It looks at all the skills of the lesson.
- **Proposed fix:** Use only the skills of the project, also for the first suggestion. Add a test.

#### AR-5: s6-break: the reference solution releases a model for a group that was never tested (also QA-2)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s6-break/solution.py and tests.py; hint 3 in content/lessons/101/6-choosing.yaml
- **Steps:** Call `release` with a group that had 0 of 3 before and is missing from the new test.
- **Expected:** False: "A group that is missing from the new test can't be called safe."
- **Actual:** True.
- **Cause:** `after.get(group, 0)` treats "not tested" as 0%, and 0 isn't worse than 0.
- **Proposed fix:** Check that the group is in `after`. Correct the hint and add a test.

#### AR-6: d-agent: the reference solution says that nothing was booked although a table is booked (also QA-3)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/d-agent/solution.py; hint 3 in content/lessons/101/debug.yaml
- **Steps:** Call `summarise` with a booking that succeeded, followed by one that failed.
- **Expected:** `booked` is True: "If a booking really succeeded".
- **Actual:** `booked` is False, with "I couldn't book a table".
- **Cause:** It looks only at the last booking.
- **Proposed fix:** Look for any successful booking, in the solution and in the hint. Add a test.

#### AR-7: s5-check accepts a guard that buys after the answer "no"

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s5-check/accepted.json and tests.py
- **Steps:** Use the version in accepted.json (`if not ask(...)`), with an `ask` that returns the text "no".
- **Expected:** Nothing is bought: "Only if the answer is `True` does the tool run."
- **Actual:** The tool runs, and all 8 tests pass.
- **Cause:** accepted.json lists it as right, against the task.
- **Proposed fix:** Move it to mutants.json and test the answer "no".

#### AR-8: Projects B and C: the reference solution crashes on a reading that lacks a measurement (also BA-7, QA-13)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b/solution.py and project-c/solution.py, `complete()` and `learn()`
- **Steps:** Give `learn` a later reading without the second measurement, or a first reading without the first one.
- **Expected:** "Readings with a missing value are left out." The test for `decide` treats an absent key as missing.
- **Actual:** KeyError ('heat' in B, 'power' in C). In the second case, the first measurement is never considered.
- **Cause:** `complete()` checks only the values that are there.
- **Proposed fix:** Check for every measurement, and add a test with an absent key.

#### AR-9: Projects B and C: a machine whose sensor sends NaN is left to run

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b/solution.py and project-c/solution.py, `decide()`
- **Steps:** Call `decide` with NaN as a measurement.
- **Expected:** `ask`, by a person: the value "isn't a number".
- **Actual:** `run`, by the model: "shaking is nan, and the line is 5.2".
- **Cause:** NaN is a float in Python, and every comparison with it is False.
- **Proposed fix:** Use `math.isfinite`, or say in the task that NaN doesn't occur.

#### AR-10: x-agents: a budget that is spent exactly is refused because of rounding (also QA-12)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/x-agents/solution.py
- **Steps:** Three steps at 0.1 each, with a budget of 0.3.
- **Expected:** All three run.
- **Actual:** It stops after two, with `done` False and 0.2 spent.
- **Cause:** There is no tolerance. r-agents-1 and p-watch in this lesson allow for rounding.
- **Proposed fix:** Add the same tolerance, a sentence in the task and a test.

#### QA-7: s5-break accepts a bare "error" and a run that is "done" at its limit

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s5-break/tests.py
- **Steps:** Return just "error" for every exception. Separately, return `done: True` when `max_steps` is reached.
- **Expected:** Both fail: the text must say what kind of error it was, and a run that was stopped isn't done.
- **Actual:** 7 of 7 tests pass each time.
- **Cause:** The tests look only for the word, and `test_limit` doesn't look at `done`.
- **Proposed fix:** Check both, and add both mistakes to mutants.json.

#### QA-8: s1-check doesn't test `can_win(0)`

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s1-check/tests.py
- **Steps:** Write `can_win` with `if stones <= 3: return True`, and a `best_move` that takes 1 to 3 stones directly.
- **Expected:** It fails, because the task says that 0 stones is False.
- **Actual:** 6 of 6 tests pass.
- **Cause:** No test calls `can_win(0)`.
- **Proposed fix:** Add that test and the mistake.

#### QA-9: s4-check accepts numbers from text facts and from the names of facts

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s4-check/tests.py
- **Steps:** Collect the known numbers from `str(facts)`.
- **Expected:** It fails: facts that are texts "don't count".
- **Actual:** 7 of 7 tests pass.
- **Cause:** No fact in the tests has such a number.
- **Proposed fix:** Add a fact such as "Trail 300" and a text with 300.

#### QA-10: Four practice tasks accept wrong solutions

**Severity:** minor. **Status:** fixed. The last part, in p-which, was fixed after [Round 4](#round-4).

- **Where:** content/lessons/101/exercises/p-which, p-nearest, p-watch and d-agent (tests.py)
- **Steps:** p-which: look only whether a fact is present. p-nearest: break ties by the alphabet. p-watch: handle only 1 or 2 weeks in a row. d-agent: accept any result that contains "booked".
- **Expected:** All four fail.
- **Actual:** All tests pass (8, 6, 8 and 5).
- **Cause:** There is no fact with the value False, no tie that the alphabet gets wrong, no run of 3, and no "error: fully booked".
- **Proposed fix:** Add one test for each.

#### BA-4: "Three strengths that no other kind of AI has" contradicts the lesson itself

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/1-rules.yaml, "What rules are good at, and where they end"
- **Steps:** Compare the sentence with Sections 1 to 3.
- **Expected:** A claim that holds for the models in this lesson.
- **Actual:** The learned mango model is one number: it can be read and always gives the same answer. The right answer of s3-q2 is "A simple model whose rules can be read". Deep Blue needed special chips.
- **Cause:** The sentence compares rules with large networks but says "no other kind".
- **Proposed fix:** Write "Rules have three strengths", and say that simple trained models share the first two.

#### BA-6: The player "that can't be beaten" loses from 4, 8 and 12 stones

**Severity:** minor. **Status:** fixed, in the plan too (BA-R4-3).

- **Where:** content/lessons/101/1-rules.yaml, s1-check and "Rules that beat a champion"
- **Steps:** Run the reference solution for 1 to 13 stones.
- **Expected:** The promise matches the program.
- **Actual:** `can_win` is False for 4, 8 and 12. The task admits it two lines later.
- **Cause:** The condition is missing.
- **Proposed fix:** Write "a player that never misses a win".

#### PO-4: The lesson contradicts itself on how its AI words fit together (also BA-R3-2, PO-R3-1)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/1-rules.yaml (lines 28 and 43), 4-new-things.yaml (line 164), content/lessons/101/exercises/p-which/starter.py
- **Steps:** Read the three places, then the brief and tests of p-which.
- **Expected:** Deep learning lies inside machine learning, and that inside AI. Generative AI is a use of machine learning, today nearly always deep. An agent is a way to use AI.
- **Actual:** Section 1: "each of the first three contains the next", so deep learning would contain generative AI. Section 4: the four words "lie one inside the other". The starter goes "from the widest to the narrowest" and ends with agent. The tests expect generative AI without deep learning, and an agent that never learned.
- **Cause:** Three nested words were extended to four and five.
- **Proposed fix:** Section 1: "each of the first two contains the next", with a new title. Section 4: "nearly all generative AI is deep learning today; your picture maker is an exception". Starter: "in this order".

#### BA-R3-1: "Errors stay in one step" in a workflow is contradicted by the lesson's own demo

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/5-agents.yaml, "What you gain, and what you pay"
- **Steps:** Compare the last row of the table with the demo on the same page, evening "19:00 is full".
- **Expected:** The comparison holds.
- **Actual:** The workflow's booking fails, and it still sends "Your table is booked for 19:00." The 60% for ten steps also holds for a fixed chain of ten.
- **Cause:** Who chooses the steps was mixed up with whether they build on each other.
- **Proposed fix:** Say that errors can be passed on in both: in a workflow along a known path, where a check is easy to place, and in an agent along a path that nobody planned.

#### BA-R3-3: Three review questions repeat the lesson, although the page says that the situation is new

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/reviews.yaml, choosing-13, choosing-12 and rules-14
- **Steps:** Compare them with s6-check, s6-p and practice-8.
- **Expected:** "You haven't seen this situation in the lesson" is true.
- **Actual:** choosing-13 asks for the order of rules, model and person, which is the lesson's picture and task. choosing-12 repeats the decision of s6-p. The answer of rules-14 is in the explanation of practice-8 (the weakest of the three cases).
- **Cause:** They were written from the summary of the lesson.
- **Proposed fix:** Give each a new case. Keep the ids and option positions.

#### BA-R3-4: The picture maker announces a new picture and often shows an old one

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s4-build/starter.py and solution.py, last lines
- **Steps:** Run the solution several times.
- **Expected:** After "of these, new: 6" and "one of them:" comes a new picture.
- **Actual:** It prints the first drawing. 33% of 3,000 drawings were copies.
- **Cause:** `drawn[0]` is any drawing.
- **Proposed fix:** Print the first one for which `is_new` is True.

#### PO-3: s5-check needs Python that the lesson neither teaches nor announces

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/lesson.yaml (intro), 5-agents.yaml (s5-check), 1-rules.yaml (s1-check)
- **Steps:** Work up to the two section checks as a beginner, without hints.
- **Expected:** They need only what was taught or announced.
- **Actual:** A function that builds a function, `**inputs` in a `def`, and the trap of the loop variable appear only in hints, and hints count as help. For s1-check, a function that calls itself appears only in a hint, but a loop or `stones % 4` works too.
- **Cause:** The intro says only "You need some Python".
- **Proposed fix:** Add a short example before each check, or name both techniques in the intro.

#### PO-5: Three small wording faults

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/6-choosing.yaml (s6-q2); components/DemosF1.tsx (Pictures); content/lessons/101/exercises/s2-check/starter.py and solution.py
- **Steps:** Read the three places. In the demo, draw until exactly one picture is new.
- **Expected:** Known terms, right grammar, one name for one thing.
- **Actual:** "Parameters" of a model is never explained. The demo says "1 new that make sense". The brief has a box of peaches, and the code a parcel.
- **Cause:** Slips.
- **Proposed fix:** "The number of weights in both models", "1 new that makes sense", and "box" in both places.

#### PO-7: At 320 pixels, two demos lose the comparison that they are there to show

**Severity:** minor. **Status:** fixed.

- **Where:** app/globals.css, `.pictures` and `.bars`
- **Steps:** Open Sections 4 and 6 in a window 320 pixels wide.
- **Expected:** Several pictures in a row, and bars that can be compared.
- **Actual:** One picture in each row. The longest bar is 22 pixels, and the others are 7.1, 3.9 and 2.5. At 360 pixels it works.
- **Cause:** Two columns need 221 pixels, and there are 219. The names and amounts don't wrap.
- **Proposed fix:** Use a smaller minimum width, and give the bar a row of its own on narrow screens.

#### PO-R3-3: read-agents-2 refers to a line that isn't in the program shown

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/extra.yaml, read-agents-1 and read-agents-2
- **Steps:** Read both questions.
- **Expected:** The program contains the line that is moved.
- **Actual:** "Someone moves `history = []` into the loop", but the program above has no such line.
- **Cause:** The program was shortened.
- **Proposed fix:** Add `history = []` as its first line.

#### QA-R3-3: In high-contrast mode, the 3 by 3 picture and the cost bars are blank

**Severity:** minor. **Status:** fixed.

- **Where:** app/globals.css, `.cells` and `.bars`
- **Steps:** Turn on forced colours. In Section 3 press "Left column". Then open the demo in Section 6.
- **Expected:** Lit cells and bars can be seen.
- **Actual:** All nine cells have the same colours. The lead found that all four bars are white too. The tables and numbers remain.
- **Cause:** The state is shown only by a background colour, which this mode replaces.
- **Proposed fix:** Add a `forced-colors` rule with `Highlight` and `forced-color-adjust: none` for both.

#### QA-14: Projects B and C speak of four prices, but there are three

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/projects.yaml, lines 65 and 128
- **Steps:** Compare the last small step with requirement 5.
- **Expected:** The same number.
- **Actual:** "The four prices from the requirements": there are breakdown, repair and person.
- **Cause:** A slip.
- **Proposed fix:** Write "three prices".

#### AR-4: Made-up lesson addresses are stored on disk without a limit

**Severity:** minor. **Status:** fixed.

- **Where:** app/lessons/[lesson]/page.tsx and app/lessons/[lesson]/[part]/page.tsx
- **Steps:** In a copy of the built site, request /lessons/101/new1 to new100. Open /lessons/0x65, /lessons/0101 and /lessons/101.0.
- **Expected:** 404, and nothing is stored. A lesson has one address.
- **Actual:** 100 answers with 404 added 34 MB. The three odd addresses show F1 with status 200.
- **Cause:** The pages accept every value, and Next stores each result. Older than F1.
- **Proposed fix:** `export const dynamicParams = false` in both pages, after reading the guide for this version of Next. Then measure again.

#### QA-15: No check looks at the home page's buttons, order or stage numbers

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs; app/page.tsx
- **Steps:** Search scripts/ and tests/ for the buttons. QA also built a copy whose button led to Lesson 1.
- **Expected:** A check fails.
- **Actual:** Nothing mentions them, and QA's checks passed on the broken copy.
- **Cause:** The home page is only a place to begin.
- **Proposed fix:** Check both links, the order of the lessons and the stage numbers.

#### QA-16: Some faults in the F1 demos aren't caught

**Severity:** minor. **Status:** fixed. The last part, the curly apostrophe, was fixed after [Round 4](#round-4).

- **Where:** tests/demos.test.ts; journey `demos` in scripts/check-browser.mjs; lib/demos-f1.ts
- **Steps:** In a copy: swap the two kinds of mistake in the line demo, use `<=` for the free seats, or drop the curly apostrophe.
- **Expected:** Each makes a check fail.
- **Actual:** None does.
- **Cause:** The check reads only the total, and no unit test has exactly 4 free seats or a curly apostrophe. The part about `goOnTo` is dropped, because the browser check covers it.
- **Proposed fix:** Check the whole sentence, and add the two unit cases.

#### BA-8: The plan's hours and weeks leave out the foundation track

**Severity:** minor. **Status:** fixed.

- **Where:** docs/PLAN.md, section 2, Depth and Pace
- **Steps:** Add up section 3 at 10 hours a lesson and 30 a stage finish.
- **Expected:** Matching totals, or a note.
- **Actual:** It says 680 hours and 62 weeks. That is 670 without the 18 lessons of the track.
- **Cause:** Section 2 wasn't updated.
- **Proposed fix:** Say that the track is extra until the length of F2 to F18 is agreed, or update both rows.

#### BA-9: The README describes the browser check as it was before F1 (also AR-12, QA-17)

**Severity:** minor. **Status:** fixed.

- **Where:** README.md, line 74, and "Known limits"
- **Steps:** Compare with scripts/check-browser.mjs.
- **Expected:** Three lessons and three learners.
- **Actual:** "Both lessons" and "Two of the learners". The known limits also name `s1-break`, `s2-break` and `s2-build` without a lesson, and F1 now has tasks with the same names.
- **Cause:** Not updated.
- **Proposed fix:** Write "all three lessons" and "Three of the learners", and add "of Lesson 1" to the known limit.

## Findings rejected or changed

| Finding | Decision | Reason |
|---|---|---|
| BA-5, Deep Blue used only rules set by people | Rejected | I read the team's own paper (sjeng.org/ftp/deepblue.pdf). It says that "the large majority of the features and weights" were "created/tuned by hand", with two exceptions. The lesson's sentence is a fair simplification, and the answer doesn't depend on it. All four reviewers agree. |
| PO-6, F1 mentions lessons that don't exist yet | Rejected | Lesson 1 does the same, none of the mentions is a link, and the home page says which lessons are planned. All four reviewers agree. |
| AR-1 and QA-5, a second evaluation | Major to minor | It needs a sync in flight at the right moment. Nothing is lost, and both pages explain it. |
| QA-2 and QA-3, reference solutions of s6-break and d-agent | Major to minor | Both need an unusual input, and a learner's right solution passes. |
| QA-11, s1-break refuses a right solution | Minor to major | By our definition, a refused right answer is major. The message is also untrue, and moving the rules is a natural first try. |
| BA-1, answer key | Stays major | The answer is true for some wanted values and false for others, and the question is optional. A key that is always false would be critical. |
| PO-3, unannounced Python | Reduced | s1-check doesn't need a function that calls itself. |
| QA-16, wording of `goOnTo` | Dropped | The browser check looks for "Go on to". |

## Coverage in rounds 1 to 3

The evidence comes from the reviewer named, unless it says "Lead". A FAIL points to defects.

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | FAIL | Read the whole lesson and checked its sums. BA-1, BA-4, BA-6, BA-R3-1, PO-4. AlexNet, Air Canada, Amazon and the AI Act weren't looked up |
| Requirements traced to evidence | Business analyst | FAIL | All planned parts exist. PO-1, QA-4 |
| Business logic | Business analyst | FAIL | AR-1, AR-8. First reviews are due the next day, and all 6 skills become Demonstrated |
| End-to-end | Business analyst | PASS | F1 from start to end in Chromium, and the main path in Firefox |
| Requirement drift | Business analyst | FAIL | BA-8, BA-9 |
| Mock data leakage | Business analyst | PASS | The export of a test learner held only their own results. No placeholder text on the pages opened |
| Data simulation is admitted | Business analyst | PASS | Sections 5 and 6, Project A and the support files say what is made up |
| Incomplete implementation | Business analyst | PASS | check:content: 130 exercises, 546 deliberate mistakes, 0 problems. All six demos respond |
| Reviews in new situations | Business analyst | FAIL | BA-R3-3 |
| Depth and practical value | Product owner | FAIL | PO-3. 625 minutes, by the lesson's own estimates |
| Wording and clarity | Product owner | FAIL | PO-4, PO-5, PO-R3-3, QA-14, BA-R3-4 |
| UI | Product owner | PASS | Screenshots of 23 pages at three widths, and of all demos |
| UX | Product owner | FAIL | PO-1, PO-R3-2, AR-1, AR-2 |
| Navigation | Product owner | PASS | Next, Back, refresh, deep links and 404 pages work |
| Responsive | Product owner | FAIL | PO-7, only at 320 pixels. No page scrolls sideways |
| Accessibility | Product owner, QA | FAIL | QA-R3-3. axe-core found no contrast or name problems on 23 pages. Screen reader and a full lesson by keyboard: NOT TESTED |
| Compatibility | Product owner, Lead | PASS | Firefox 162: 59 of 59, also run by the lead. WebKit 2.52: 58 of 58. Safari and real phones: NOT TESTED |
| API | Architect | PASS | Wrong input gives 400, too much 413, no session 401 |
| Database | Architect | PASS | PGlite and PostgreSQL 16: repeated and simultaneous saves keep the first result |
| Integration | Architect | PASS | The whole of F1 with its database, and everything back after the browser's copy was erased |
| State management | Architect | FAIL | AR-2, PO-1. Six made-up histories were stored completely |
| Concurrency | Architect | FAIL | AR-1. 30 syncs at once on the server lost nothing |
| Security | Architect | FAIL | AR-4, AR-7. Foreign ids and origins, SQL in input and repeated wrong passwords are refused |
| Performance | Architect | PASS | F1 pages load about 600 KB. Server median 8 to 11 ms |
| Load | Architect | PASS | 50 learners, 250 saves, 0 failures |
| Stress | Architect | PASS | 200 learners, 600 saves, 0 failures. The breaking point wasn't looked for |
| Reliability | Architect | PASS | With PostgreSQL stopped, pages open and the learner is told. Saving works again after its restart |
| Recovery | Architect | PASS | Three forced stops of the server lost no confirmed save |
| Deployment | Architect | PASS | The build starts elsewhere with both databases. A new build and Render: NOT TESTED |
| Data lifecycle | Architect | PASS | Guest to account, export and restore were run. Deletion was only read |
| Silent failures | Architect | FAIL | AR-5, AR-9. The site's own code keeps the work or shows a status |
| Duplicate implementation | Architect | PASS | Unit tests compare the demos with the Python files |
| Dead code | Architect | PASS | No unused code or support file found |
| Hardcoded values | Architect | PASS | The course numbers are in one place |
| Architecture | Architect | PASS | Read the changed code and commits 03e579c, c8d18b4 and 3a85081 |
| Dependencies exist | Architect | PASS | All packages are installed at matching versions |
| Technical debt | Architect | FAIL | AR-3, BA-9 |
| Adaptive help | Architect, QA | FAIL | AR-R3-1, QA-R3-1 |
| Functional | QA | FAIL | All 66 steps work. AR-1, AR-5, AR-6 |
| Negative | QA | FAIL | AR-8. Empty code, syntax errors and endless loops are handled |
| Boundary | QA | FAIL | QA-8, AR-10 |
| Exploratory | QA | FAIL | QA-14, BA-9. Double clicks and two tabs lose nothing |
| Regression | QA, Lead | PASS | Work from the version before F1 was kept. QA left out five journeys, and the lead ran them: sectionOne, projectsAndEvaluation, wrongAnswerThenCode, weakExplanationThenTwoMisses and stuckProjectThenSetup all passed |
| Exercise tests accept right answers | QA | FAIL | QA-11. All 130 solutions pass in three browser engines |
| Exercise tests refuse wrong answers | QA | FAIL | QA-1, QA-4, QA-7 to QA-10, AR-7. All 130 starters fail |
| Fake functionality | QA | PASS | Every demo follows its inputs |
| False success messages | QA | PASS | What the page called passed was in the database. PO-1 is counted under UX |
| Broken integrations | QA | PASS | Python, saving and accounts work in three engines. Render: NOT TESTED |
| Test bias | QA | FAIL | QA-1, QA-11, AR-3 |
| False test coverage | QA | FAIL | QA-15, QA-7 |
| Mutation testing | QA | FAIL | 51 of 544 changed solutions survived, most without a real difference. QA-16 |

## Requirement traceability after rounds 1 to 3

From the business analyst's evidence, with the lead's additions.

| Requirement | Evidence | Met? |
|---|---|---|
| About 10 hours of depth | 625 minutes: sections 260, practice 70, debug lab 50, projects 185, evaluation 60 | Yes, by estimate |
| For beginners who know some Python | No earlier AI knowledge is needed. One check needs unannounced Python (PO-3) | Partly |
| Six sections, each with build, break and check | All exist, and their reference solutions pass | Yes |
| Practice set, debug lab, evaluation | 13 items, 3 tickets, 2 versions. The report in the evaluation isn't really tested (QA-1) | Partly |
| Projects: hotel (guided), pumps (alone), lorries (reserve) | All exist and can be passed. Tests and small steps have gaps (QA-4, QA-R3-1) | Partly |
| No real models, and stand-ins say so | Texts in Sections 5 and 6, Project A and the support files | Yes |
| Order F1, short tour, Lesson 1 | Right on the home page, on Today and in "Go on to". No check guards the home page (QA-15) | Yes |
| Existing learners keep all saved work | Lead: 63 of 63, 133 of 133, 138 of 138 and 201 of 201 results stored. Drafts and an open evaluation from the version before F1 were kept | Yes |
| Existing learners are led on sensibly | PO-1, PO-R3-2 | Partly |
| Reviews in situations that the lesson doesn't use | Three questions repeat it (BA-R3-3) | Partly |
| The six fixes of commit 03e579c | Read by the architect, checks run by the business analyst, five of them undone in a copy by QA | Yes |

## Notes

- The architect changed the mode of /tmp/claude-0/s to 755 while setting up PostgreSQL. The old mode is unknown. It is a temporary folder outside the repository.
- Requests to odd addresses left pages in the ignored folder .next/server/route-cache. git ignores that folder.

## Round 4

2026-12-23, on commit cd82300, which fixes the defects of rounds 1 to 3. **Verdict then: FAIL**, because one major defect was open. The text describes that commit. The status lines are those of the [second retest](#round-4-second-retest), in which all of these defects were found fixed.

- **Fixed:** 36 of 38. The small steps of Projects B and C can now be followed. My own code, written from the text of steps 1 to 3, passes exactly the tests of those steps in both projects. check:content now guards this with steps.json.
- **Still open from before:** QA-10 and QA-16, each in one part.
- **New:** 10 defects. Five come from the fixes themselves (QA-R4-3, QA-R4-7, BA-R4-1, BA-R4-2 and BA-R4-3). Four are weak or missing tests (QA-R4-2, QA-R4-4, QA-R4-5 and QA-R4-6). QA-R4-1 was there before and wasn't found in rounds 1 to 3.
- **Why QA-R4-1 is major:** it is the same kind of fault as QA-4. The project page tells a learner that the work is right although written requirements are missing. Only QA found it. I reproduced it, so one voice is enough.

### Open from earlier rounds (now fixed)

**QA-10, p-which.** Replace `system.get("makes_new_content")` with `"makes_new_content" in system`. Expected: it fails for a trained system where this is False. Actual: 8 of 8 tests pass. The new case sets every fact to False, so this check is never reached. Fix: add a system with `learned_from_examples` True and `makes_new_content` False, and the mistake to mutants.json.

**QA-16, curly apostrophe.** In a copy, remove `.replaceAll("’", "'")` from `firstRule`. Expected: a test fails. Actual: 14 of 14 pass, because "I don’t have much time" gives rule 1 with and without it. Fix: test "The price’s fine", which gives -1 with it and 1 without it.

### New defects

#### QA-R4-1: Projects B and C pass without four things that they ask for (the rest of QA-4)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_cost, test_report, test_margin, test_close) and mutants.json
- **Steps:** In the Project B solution, make four changes: `cost` gives "stop" no price, `false_alarms` counts only "repair", `best_margin` ignores its `prices`, and `decide` always looks at "shaking". Press Check. In Project C, make the first three.
- **Expected:** It fails. Requirement 5 gives "stop" the price of a repair, requirement 4 counts healthy ones that got "stop" or "repair", `prices` is a parameter of `best_margin`, and small step 3 says to look up the measurement that the model learned.
- **Actual:** 15 of 15 tests pass in the browser, in B with all four and in C with the first three, and the pass is stored in the database. The fourth is caught in C by `test_real`. The B program lets a machine run at 90 if the model learned heat with a line at 50.
- **Cause:** No reading in `test_cost` or `test_report` is above a limit, the test prices give the same margin as the default ones, and every test of `decide` uses a model that learned the first measurement.
- **Proposed fix:** Four cases, which I ran against the faulty versions; each catches its fault in both projects: `cost` of one healthy reading above a limit is 100. The same reading is 1 false alarm. With the readings of `test_margin` and prices of 10, 10 and 1000 (breakdown, repair, person), the best margin is 0. A model for the second measurement decides `repair` at 90. Add the four mistakes to both mutants.json.

#### QA-R4-2: Projects B and C don't test the new rule that `learn` leaves out values that aren't numbers (also found by BA, AR)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b/tests.py and project-c/tests.py (test_learn_gaps); content/lessons/101/projects.yaml, first small step
- **Steps:** In `learn`, leave out only absent values and None. Run the tests. Then learn from the readings (1, 1) fine, (5, 9) broken, (8, nan) fine and (9, nan) fine.
- **Expected:** A test fails: a reading is left out if a measurement "is missing or isn't a number".
- **Actual:** 15 of 15 tests pass in both projects. This version learns heat with a line at 9, and the reference learns shaking at 5. The text "?" stops it with a TypeError. A version that also drops readings with a 0 passes too.
- **Cause:** The nan reading in the test doesn't change the result. The mistake "nan counts as a number" is caught only through `decide`.
- **Proposed fix:** Use the four readings above, and add one with a text and one with a 0. Add a mistake that changes only `learn`. Write "missing or isn't a number" in the first small step too.

#### QA-R4-3: The second hint of x-agents gives a check that the new test refuses (also found by BA, PO)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/extra.yaml, x-agents, second hint
- **Steps:** Use the check from the hint: `spent + price > budget`, then `break`. Press Check.
- **Expected:** Code that follows a hint passes.
- **Actual:** 4 of 5 tests pass: "Three steps at 0.1 fit into 0.3. The computer adds them up to 0.30000000000000004."
- **Cause:** The fix for AR-10 changed the task, the solution and the test, but not the hint. It stays minor, because the task text and the message both name the tiny difference, and the practice is optional.
- **Proposed fix:** Write `spent + price > budget + 1e-9` in the hint, and say that the tiny amount is for rounding.

#### QA-R4-4: s5-break accepts a loop that doesn't look at which action was repeated

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s5-break/tests.py and mutants.json
- **Steps:** Count repeats by input and result only, without the action. Run the tests.
- **Expected:** It fails: the task speaks of the same action with the same input and the same result.
- **Actual:** 7 of 7 tests pass.
- **Cause:** Every test uses one tool.
- **Proposed fix:** Add a test with three tools that get the same input and give the same result, and add the mistake.

#### QA-R4-5: The new unit test for the project help passes when its fix is undone (also found by PO, AR)

**Severity:** minor. **Status:** fixed.

- **Where:** tests/adapt.test.ts, "a stuck project suggests an idea that it uses, also when another skill is weaker"
- **Steps:** In a copy, let `projectIdea` look at all skills of the lesson again. Run node --test tests/adapt.test.ts.
- **Expected:** The test fails, because this is the fault AR-R3-1.
- **Actual:** 24 of 24 pass. With a history where layers really is the weakest skill, the changed copy suggests layers for Projects B and C, and the site's code suggests rules.
- **Cause:** The test answers everything correctly first. A later wrong answer doesn't undo that, so no skill is weaker.
- **Proposed fix:** Give the wrong answer through the `except` argument of `section()`. Also check that the other skill really is the weakest.

#### QA-R4-6: No check notices when the fix for AR-2 is undone

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, evaluationsOnTwoDevices; components/Evaluation.tsx
- **Steps:** Search the check for the message "The database can’t be reached". QA also built a copy without the new line and ran the check.
- **Expected:** A check that the message goes away when saving works again.
- **Actual:** The check looks only that the message appears. In QA's copy the old fault was back, and no check named it.
- **Cause:** The fix came without a check.
- **Proposed fix:** Let one sync fail after Start, and check that the message disappears.

#### QA-R4-7: On the narrowest phones, the amounts and bars of the cost demo stick out of their box (also found by PO)

**Severity:** minor. **Status:** fixed.

- **Where:** app/globals.css, `.bars` below 600 pixels; the demo in Section 6
- **Steps:** Open Section 6 at 320 pixels. Then choose 100,000 messages and 5 euros for a mistake.
- **Expected:** Names, amounts and bars stay inside the grey box.
- **Actual:** The text ends 1 pixel outside the box at the start and 33 pixels outside at worst, at the edge of the screen. At 340 pixels it is 13, and at 360 it fits. Everything can still be read, and the page doesn't scroll sideways.
- **Cause:** The fix for PO-7 removed `.bars small { display: block }`, so the word "cheapest" shares a line that can't wrap.
- **Proposed fix:** Put that rule back below 600 pixels. I tried it on the page: at 320, 340 and 360 pixels, everything stays inside at all slider positions. Check the width of the table at 320 pixels.

#### BA-R4-1: The picture maker's Run ends with an unexplained StopIteration when no picture is new

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s4-build: starter.py, guided.py and solution.py, last line
- **Steps:** Write `draw` so that it always takes the first row. Press Run.
- **Expected:** The program says that there is no new picture.
- **Actual:** "of these, new: 0", "a new one:" and then "Line 37: StopIteration: " without a text.
- **Cause:** The fix for BA-R3-4 uses `next(...)` without a default, in code that the learner didn't write.
- **Proposed fix:** Collect the new pictures in a list, and print "none" if it is empty.

#### BA-R4-2: Today says "Look at Short tour" (also found by PO)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Today.tsx, the branch `unopened`; lib/status.ts, `lessonName`
- **Steps:** Open /today with F1 and Lesson 1 finished, but not the short tour.
- **Expected:** "The short tour" and "Look at the short tour", as in "Go on to the short tour".
- **Actual:** "Short tour, “How AI models work”, is there as well." and the button "Look at Short tour".
- **Cause:** The new text for PO-1 uses the bare label.
- **Proposed fix:** Use one helper for this text and for "Go on to".

#### BA-R4-3: The plan still promises a game player that can't be beaten (also found by AR)

**Severity:** minor. **Status:** fixed.

- **Where:** docs/PLAN.md, line 73
- **Steps:** Compare the row "Clever without learning" with s1-check.
- **Expected:** The promise that the lesson now makes.
- **Actual:** "a game player that can't be beaten". The player loses from 4, 8 and 12 stones.
- **Cause:** BA-6 was corrected only in the lesson.
- **Proposed fix:** Write "a game player that never misses a win".

In the headings, BA is the business analyst, PO the product owner and AR the architect.

No finding of this round was rejected. Reports of the same fault were merged.

### What was run

| Check | By | Result |
|---|---|---|
| Unit tests | Lead | 136 of 136 |
| check:content | Lead | 130 exercises, 571 deliberate mistakes, 217 right answers in other words, 0 problems |
| Wrong versions from rounds 1 to 3 | Lead | All refused, except the one of QA-10. The right version of QA-11 passes |
| Browser check, Chromium | Lead | layout, foundation, demos and evaluationsOnTwoDevices passed, with no console errors |
| Browser check, all journeys | Product owner, Architect | The full runs had timeouts while waiting for Python on the busy machine (12 and 4 journeys). Repeated alone, these journeys passed |
| Main path in Firefox and WebKit | Lead | 59 of 59 and 58 of 58 |
| Today and the button after F1, six histories | Lead | Right targets each time. The wording of one is BA-R4-2 |
| Two devices with a failed sync (AR-2) | Lead | The message went away, and the open evaluation was offered |
| Made-up addresses (AR-4) | Lead, Architect, QA | 404. The architect and QA measured that nothing is stored |
| 50 learners at once, 250 saves | Architect | 0 failures |
| Server killed while saving | Architect | None of 654 confirmed saves was lost |

### Areas in round 4

| Area | Status | Evidence |
|---|---|---|
| Facts and answer keys | PASS | The changed questions, sums and explanations were read by all four reviewers and the lead. No wrong key |
| Requirements traced to evidence | FAIL | QA-R4-1, QA-R4-2 |
| Requirement drift | FAIL | BA-R4-3 |
| Business logic, UX, navigation | PASS | Six histories, and two devices with a broken connection |
| Wording and clarity | FAIL | BA-R4-1, BA-R4-2, QA-R4-3 |
| Responsive | FAIL | QA-R4-7, only below 360 pixels |
| Accessibility | PASS | High contrast works, and axe-core found nothing new on 14 pages. Screen reader and a full lesson by keyboard: NOT TESTED |
| Compatibility | PASS | Chromium, Firefox and WebKit. Safari and real phones: NOT TESTED |
| API, security, load, recovery | PASS | Architect. PostgreSQL and the test with 200 learners weren't repeated, because the server's code is unchanged |
| Exercise tests accept right answers | FAIL | QA-R4-3 |
| Exercise tests refuse wrong answers | FAIL | QA-R4-1, QA-R4-2, QA-R4-4, QA-10 |
| Tests that guard the fixes | FAIL | QA-R4-5, QA-R4-6, QA-16 |
| Deployment | NOT TESTED | The build in the repository starts and works. Render was left alone |

### Advice for the second retest

Fix QA-R4-1 first, because it alone keeps the verdict at FAIL. For each new test, undo the fix once in a copy and see the test fail. Three of the open defects would have been found that way.

## Round 4, second retest

2026-12-23, on commit 5e5d5d2, which fixes the 12 defects that round 4 left open. **Verdict then: FAIL**, because one major defect was open. The text describes that commit. The status lines are those of the [third retest](#round-4-third-retest), in which its 5 new defects were found fixed.

- **Fixed:** all 12, QA-10 and QA-16 among them. I repeated the steps of each one.
- **New:** 5 defects, 1 major and 4 minor. QA-R5-2 comes from this round's fixes. The other four are gaps in the tests of the three projects that no earlier round found.
- **What a learner notices:** correct work passes. The danger is the other way round: a program with a mistake is also called right.
- **Why QA-R5-1 is major:** the brief is about a pump that must stop above its limit. An ordinary loop mistake lets it go on, and the page says that all tests passed. Only QA found it. I reproduced it in the browser.
- **Rejected:** nothing. Reports of the same fault were merged. All severities stay as reported.

R5 in a number means that the defect was found in this retest.

### New defects

#### QA-R5-1: Projects B and C pass although a safety limit is ignored for the measurement that the model learned

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_limit, test_limit_first, test_real) and mutants.json
- **Steps:** In `decide` of Project B, set `stop = False`, let the loop over the limits do `stop = known(value) and value > limit`, and return "stop" after the loop `if stop`. So only the last limit counts. Press Check, then Run. In the Project C solution, add `name != model["name"] and` in front of `known(value) and value > limit`. Press Check.
- **Expected:** The check fails. Requirement 2: a value above its limit gives "stop", by "rule", before anything else.
- **Actual:** "19 of 19 tests passed" in both, and both passes are stored in the database. In B, Run prints `{'shaking': 12.5, 'heat': 70} -> {'action': 'repair', 'by': 'model', ...}`, although the limit for shaking is 11. The second change also passes in B. The first one is caught in C, by test_real only.
- **Cause:** Both limit tests put the high value into the second measurement, and the model there looks at the first. In test_real, "repair" and "stop" count the same for the pump with 12.5.
- **Proposed fix:** In test_limit, also check that `_decide(_reading(101))` gives "stop" by "rule". I ran this case in both projects: the solutions pass, and both wrong versions fail. Add both mistakes to both mutants.json.

#### QA-R5-2: The new browser check for the cost demo passes when its fix is undone (also found by AR)

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, layout, "at 320 pixels, the amounts stay in their box"
- **Steps:** In a copy of the built site, remove `.bars small{display:block}`, the fix for QA-R4-7. Run the layout journey against it.
- **Expected:** The check fails.
- **Actual:** It says "ok", although the text ends 33.1 pixels outside the box at 5 euros for a mistake.
- **Cause:** The check looks only at 50 euros. There the cheapest way has a short name, and everything fits (17.6 pixels inside).
- **Proposed fix:** After End on the second slider, press ArrowLeft twice, which gives 5 euros. I ran this: it passes on the real site and fails on the copy with 33.125 pixels.

#### BA-R5-1: Projects B and C don't test five smaller points of requirements 2 and 6 (also found by PO, AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_close, test_missing, test_margin) and mutants.json
- **Steps:** Make one change at a time in the solution and run the tests:
  1. `best_margin` uses `min(margins, ...)` without `sorted`.
  2. `decide` returns by "model" for a value close to the line.
  3. `decide` has the default margin 7.
  4. `decide` looks for missing values in `LIMITS` instead of `limits`.
  5. Only C: `best_margin` passes `LIMITS` to `cost` instead of `limits`.
- **Expected:** Each fails. The smallest of equally cheap margins is wanted, a close call is by "person", the default is 0.5 (1 in C), and `limits` is a parameter.
- **Actual:** 19 of 19 tests pass each time. B refuses the fifth.
- **Cause:** In test_margin, 5 stands before the equally cheap 10. test_close reads only the action. No test leaves out the margin or gives fewer limits than `LIMITS`. In C, all values in test_margin are below the real limit of 95.
- **Why minor:** no dangerous decision passes, and the results with the project's own limits are right, apart from a tie that costs the same and the default margin.
- **Proposed fix:** I ran these cases in both projects, and each wrong version fails while the solutions pass. Use the margins `[30, 10, 5, 0]`. Add a case of best_margin with a limit of 40 for the first measurement, where 0 is best. Check `by` for a value of 51. Call `decide` once without a margin, just inside and just outside the default. Call it once with a limit and a value for only the first measurement, which must give "run". Add the mistakes to mutants.json, and keep each case in a small step that has already taught it.

#### BA-R5-2: Project A passes when `handle` ignores the facts that it is given

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a: tests.py and mutants.json
- **Steps:** Replace `draft(message, facts[topic], write)` with `draft(message, FACTS[topic], write)`. Run the tests.
- **Expected:** A test fails, because `facts` is a parameter of `handle`. For `rules` there is such a test.
- **Actual:** 16 of 16 tests pass.
- **Cause:** The only test with its own facts gives an empty dictionary.
- **Proposed fix:** Call `handle` with `facts={"breakfast": "Breakfast is from 6 to 9."}` and look for "6 to 9" in the answer. I ran it: the solution passes, and the wrong version fails. Add the mistake to mutants.json.

#### QA-R5-3: Project A accepts a draft check that also throws good drafts away

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a: tests.py (test_draft, test_first_good) and mutants.json
- **Steps:** In `draft`, replace `numbers_in(text) <= numbers_in(fact)` with `==`. Run the tests.
- **Expected:** It fails. TODO 3 wants the first text whose numbers are all in the fact, so a text may leave a number out.
- **Actual:** 16 of 16 tests pass. This version throws such a text away and pays for more calls.
- **Cause:** Every good draft in the tests repeats the whole fact.
- **Proposed fix:** Test a writer that returns "Breakfast starts at 7." for the fact "Breakfast is from 7 to 10.", and expect this text after one call. I ran it: the solution passes, and the wrong version fails. Add the mistake to mutants.json.

### The 12 defects that were open

All checked by the lead, and by all four reviewers.

| Defect | Evidence that it is fixed |
|---|---|
| QA-R4-1 | Each of the four wrong versions fails in B and in C |
| QA-R4-2 | `learn` that leaves out only None, or also drops zeros, fails in both. The small step names values that aren't numbers |
| QA-R4-3 | The check from the new hint passes 5 of 5 tests |
| QA-R4-4 | Repeats counted without the action: 7 of 8, test_other_tools fails |
| QA-R4-5 | Fix undone in a copy: the test fails (23 pass, 1 fails) |
| QA-R4-6 | Fix undone in a copy of the built site: "FAIL the message goes away once saving works again" |
| QA-R4-7 | At 320, 340 and 360 pixels, in all 35 slider positions, everything ends 17.6 pixels inside the box. Its check is QA-R5-2 |
| BA-R4-1 | In the browser: "of these, new: 0", "a new one:", "none" |
| BA-R4-2 | Today says "The short tour, “How AI models work”, is there as well." and "Look at the short tour" |
| BA-R4-3 | The plan says "a game player that never misses a win" |
| QA-10 | The wrong version of p-which: 7 of 8, test_learned fails |
| QA-16 | Fix undone in a copy: the test fails (13 pass, 1 fails) |

The 36 defects that were already closed weren't repeated one by one. The checks below cover them again in part.

### What was run in the second retest

| Check | By | Result |
|---|---|---|
| Unit tests and types | Lead | 136 of 136, no type errors |
| check:content | Lead | 130 exercises, 598 deliberate mistakes, 217 right answers in other words, 0 problems |
| Browser check, Chromium | Lead | layout, foundation, demos, evaluationsOnTwoDevices, stuckProjectThenSetup and projectsAndEvaluation passed, with no console errors |
| Browser check, Chromium | QA | 11 of the 22 journeys passed, 176 checks |
| Main path in Firefox and WebKit | Lead | 59 of 59 and 58 of 58 |
| 40 learners at once, 200 saves | Architect | 0 failures |
| Server killed while saving | Architect | None of 1,001 confirmed saves was lost |

### Areas in the second retest

| Area | Status | Evidence |
|---|---|---|
| Facts and answer keys | PASS | Business analyst. No wrong key, and no fact changed |
| Requirements traced to evidence | FAIL | QA-R5-1, BA-R5-1, BA-R5-2, QA-R5-3 |
| Requirement drift | PASS | The plan and the lesson agree |
| Business logic, UX, navigation | PASS | Several histories on Today, and two devices with a broken connection |
| Wording and clarity | PASS | The product owner and the lead read all changed texts |
| Responsive | PASS | 16 pages at three widths, and the cost demo down to 320 pixels |
| Accessibility | PASS | axe-core found no contrast or name problems on 16 pages. Screen reader and a full lesson by keyboard: NOT TESTED |
| Compatibility | PASS | Chromium, Firefox and WebKit. Safari and real phones: NOT TESTED |
| API, security, load, recovery | PASS | Architect. The server's code is unchanged. PostgreSQL and heavier load weren't repeated |
| Exercise tests accept right answers | PASS | All 217 known ones, and QA's own variants in B and C |
| Exercise tests refuse wrong answers | FAIL | QA-R5-1, BA-R5-1, BA-R5-2, QA-R5-3 |
| Tests that guard the fixes | FAIL | QA-R5-2 |
| Full browser check, all 22 journeys | NOT TESTED | No reviewer ran all of them on this commit. Eleven or more were run |
| Deployment | NOT TESTED | The build in the repository starts and works. Render was left alone |

### Before the next retest

This is the third time that the project tests turned out to have gaps (QA-4, QA-R4-1, QA-R5-1). Go through the requirements of Projects A, B and C sentence by sentence. Write at least one deliberate mistake into mutants.json for each rule and each parameter, and for both measurements where a rule holds for both. Then run check:content. For QA-R5-2, undo the CSS fix once and see the check fail. After that, run all browser journeys once.

## Round 4, third retest

2026-12-23, on commit c7a7ffe, which fixes the 5 defects that the second retest found. **Verdict then: FAIL**, because two major defects were open. The text describes that commit. The status lines are those of the [fourth retest](#round-4-fourth-retest), in which its 5 new defects were found fixed.

- **Fixed:** all 5. I repeated the steps of each one.
- **New:** 5 defects, 2 major and 3 minor. None comes from the latest fixes. All are older gaps in the tests or requirements of the three projects.
- **The generated tests are right.** I wrote `learn`, `decide`, `report`, `cost` and `best_margin` from the requirements alone, and all four reviewers did the same. Every version passes 23 of 23 tests in B and in C.
- **Why QA-R6-1 is major:** adding up the votes is the core of TODO 2. Without it the page still says "18 of 18 tests passed" and "Passed without help". Only QA found it. I reproduced it in the browser.
- **Why AR-R6-2 is major:** the architect called it minor. By our definition a refused right answer is major, as for QA-11, and copying the stated first line is a natural thing to do. In its favour, the error message is true and names what is missing.
- **Rejected:** nothing. Reports of the same fault were merged, and one part of QA's finding on Project A became QA-R6-2.

R6 in a number means that the defect was found in this retest.

### New defects

#### QA-R6-1: Project A passes although the votes of the words are never added up

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a: tests.py (the tests of TODO 2) and mutants.json
- **Steps:** In `topic_of`, replace `votes.get(topic, 0) + count / sum(counts.values())` with `count / sum(counts.values())`, so that each word overwrites the vote before it. Press Check. Separately, replace `sum(counts.values())` with `max(counts.values())`, so that a shared word gives a full vote to each topic. Run the tests.
- **Expected:** Both fail. "The topic with the largest share of all the votes wins", and a word that two topics share "gives half a vote to each".
- **Actual:** 18 of 18 tests pass both times. The first pass is stored in the database, and its score on the 7 unseen messages is 100%. Yet "Is there a garage for my kids car" goes to a person and not to parking. On 3,000 random messages of 2 to 4 known words, the first version differs from the solution in 30% and names another topic in 1.6%. The second differs in 1.2%, for example for "When can my kids swim".
- **Cause:** In no test do two words vote for the same topic so that the sum decides.
- **Proposed fix:** Two cases, which I ran. After learning `[("towel swim", "pool"), ("jam", "breakfast")]`, "jam towel swim" must give pool. After learning `[("kids swim", "pool"), ("kids eat", "breakfast"), ("car", "parking")]`, "kids swim" with a minimum of 0.7 must give pool. The solution passes both, the first version fails both, and the second version fails the second case. Add both mistakes to mutants.json.

#### AR-R6-2: Projects B and C refuse `report` when it is written as the requirements state it

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/projects.yaml, requirements 4 and 5 of project-b and project-c; test_real in both tests.py; the last lines of both starter.py
- **Steps:** In the solution of B or C, write `def report(model, readings, margin, limits):`, as in requirement 4. Press Check. Write `cost` and `best_margin` as in requirements 5 and 6 too, and press Run.
- **Expected:** It passes. If default values are needed, the requirement gives them, as requirement 2 does for `decide`.
- **Actual:** 22 of 23 tests pass. test_real fails with "TypeError: report() missing 2 required positional arguments: 'margin' and 'limits'". Run stops with the same error on line 77.
- **Cause:** test_real calls `m.report(model, UNSEEN)`, and the starter leaves out arguments of `report` and `cost`. The requirements don't say that these have defaults.
- **Proposed fix:** State the defaults: `report(model, readings, margin=0.5, limits=LIMITS)` and `cost(model, readings, margin=0.5, limits=LIMITS, prices=PRICES)`, with `margin=1` in C. The solutions already have them. Small step 2 should name the defaults of `decide` as well.

#### BA-R6-1: Projects B and C pass although `why` names the wrong measurement (also found by QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_why) and mutants.json
- **Steps:** In `decide`, let the loop over the limits only set `over = True`. After it, return "stop" with `why: f"{name} is over its limit"`, so `name` is always the last measurement. Press Check, then Run. Three more changes, one at a time: the same loop mistake for missing values, and always naming the first measurement in the reason for a close call or for the model's decision.
- **Expected:** Each fails. Requirement 3: "`why` is a short text that names the measurement behind the decision."
- **Actual:** 23 of 23 tests pass each time, in B and in C. In B, Run prints `{'shaking': 12.5, 'heat': 70} -> {'action': 'stop', 'by': 'rule', 'why': 'heat is over its limit'}`, although the limit for heat is 90.
- **Cause:** test_why tries each outcome for one measurement only.
- **Why minor:** the actions, prices and reports stay right.
- **Proposed fix:** Four more cases in test_why, which I ran in both projects. `_reading(101)` and `_reading(None)` must name the first measurement. With a model for the second one and a line at 50, `_reading(1, 70)` and `_reading(1, 51)` must name the second. The solutions pass, and all four wrong versions fail. Add them to mutants.json.

#### AR-R6-1: Projects B and C pass although `decide` has no safety limits by default (also found by QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_close) and mutants.json
- **Steps:** Change the first line of `decide` from `limits=LIMITS` to `limits={}`. Press Check, then Run.
- **Expected:** It fails. Requirement 2 gives the default `limits=LIMITS`.
- **Actual:** 23 of 23 tests pass in both. In B, Run gives "repair" for shaking of 12.5 (the limit is 11) and "run" for heat of 94 (the limit is 90). Then it stops with a TypeError at the reading without a value.
- **Cause:** Every test passes limits to `decide`, or calls `report`, which passes its own on.
- **Why minor:** the mistake is an unlikely one, `report` and `cost` still use the right limits, and Run ends with an error.
- **Proposed fix:** Call `m.decide(MODEL, reading)` with one value 1 above its limit in `LIMITS` and the other at 0, for each measurement, and expect "stop" by "rule". I ran it: the solutions pass, and this version fails in both. Put it into test_close, which already relies on a default. Add the mistake to mutants.json.

#### QA-R6-2: Project A passes when `handle` doesn't give the guest's message to the writer

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a: tests.py (the tests of TODO 4) and mutants.json
- **Steps:** In `handle`, replace `draft(message, facts[topic], write)` with `draft("", facts[topic], write)`. Run the tests.
- **Expected:** It fails. The starter says "Ask write(message, fact) for a text".
- **Actual:** 18 of 18 tests pass.
- **Cause:** test_fewer_numbers checks what the writer gets from `draft`, but no test checks what it gets through `handle`.
- **Why minor:** the stand-in writer doesn't use the message, so the answers stay the same. A real model would need it.
- **Proposed fix:** Call `handle` with a writer that notes its message, and compare it with the question. I ran it: the solution passes, and this version fails. Add the mistake to mutants.json.

### The 5 defects that were open

All checked by the lead, and by all four reviewers.

| Defect | Evidence that it is fixed |
|---|---|
| QA-R5-1 | Only the last limit counts: 19 of 23 in B, 18 of 23 in C. The learned measurement is skipped: 19 of 23 in both. test_limit fails each time |
| QA-R5-2 | Fix undone through a proxy: "FAIL at 320 pixels, the amounts stay in their box 33.125px". On the real site it says "ok" |
| BA-R5-1 | All five changes fail in B and in C, with 20 to 22 of 23 |
| BA-R5-2 | 17 of 18, test_other_facts fails |
| QA-R5-3 | 17 of 18, test_fewer_numbers fails |

The 48 defects that were closed earlier weren't all repeated. The product owner repeated or read most of them and found none open again. AR-1 was covered only by the browser check. The checks below cover the rest in part.

### What was run in the third retest

| Check | By | Result |
|---|---|---|
| Unit tests and types | Lead | 136 of 136, no type errors |
| check:content | Lead | 130 exercises, 616 deliberate mistakes, 217 right answers in other words, 0 problems |
| Browser check, Chromium, all 22 journeys | Lead | All passed in one run: 271 checks, no console errors |
| Browser check, Chromium, all 22 journeys | Business analyst, Product owner, QA | Failures or timeouts on the busy machine (1, 5 and 10 journeys). Repeated alone, these journeys passed |
| Main path in Firefox and WebKit | Lead | 59 of 59 and 58 of 58 |
| Own versions of B and C, from the requirements | Lead, all reviewers | 23 of 23 in both |
| Automatic small changes to the solutions | QA | About 1,890 each in B and C, 1,135 in A, 1,394 in the evaluation. What matters among the survivors is listed above |
| 20 learners at once, 100 saves | Architect | 0 failures |
| Server killed while saving | Architect | None of 287 confirmed saves was lost |

### Areas in the third retest

| Area | Status | Evidence |
|---|---|---|
| Facts and answer keys | PASS | Business analyst. No fact, question or key changed |
| Requirements traced to evidence | FAIL | QA-R6-1, AR-R6-2, BA-R6-1, AR-R6-1, QA-R6-2 |
| Requirement drift | PASS | projects.yaml changed only in its lists of tests |
| Business logic, UX, navigation | PASS | Product owner. Five histories on Today and after F1 |
| Wording and clarity | FAIL | AR-R6-2: the requirements leave out defaults that are needed |
| Responsive | PASS | All 11 pages of F1 at four widths, down to 320 pixels |
| Accessibility | PASS | axe-core found no contrast or name problems on the 11 pages. Screen reader and a full lesson by keyboard: NOT TESTED |
| Compatibility | PASS | Chromium, Firefox and WebKit. Safari and real phones: NOT TESTED |
| API, security, load, recovery | PASS | Architect. The server's code is unchanged. PostgreSQL and heavier load weren't repeated |
| Exercise tests accept right answers | FAIL | AR-R6-2 |
| Exercise tests refuse wrong answers | FAIL | QA-R6-1, BA-R6-1, AR-R6-1, QA-R6-2 |
| False success messages | FAIL | QA-R6-1: "Passed without help" for a program without the sum |
| Tests that guard the fixes | PASS | Each of the 5 fixes was undone or its mistake put back, and a check failed |
| Full browser check, all 22 journeys | PASS | Lead, in one run |
| Deployment | NOT TESTED | The build in the repository starts and works. Render was left alone |

### Before the fourth retest

Fix QA-R6-1 and AR-R6-2 first, because they keep the verdict at FAIL. B and C got generated tests with many mixed cases, and QA's automatic changes found little left there. Project A has no such test. Give `topic_of` one: a few small sets of messages, many mixed questions, and expected topics that were worked out by a separate program. When the defaults of `report` and `cost` are written down, test them too, because the product owner found that wrong ones pass today.

## Round 4, fourth retest

2026-12-23, on commit 4d2a3c4, which fixes the 5 defects that the third retest found. **Verdict: FAIL**, because four major defects are open.

- **Fixed:** all 5. I repeated the steps of each one.
- **New:** 6 defects, 4 major and 2 minor. AR-R7-1 and PO-R7-1 come from tests that were added in this commit: the same solutions pass with the tests of c7a7ffe. BA-R7-1 is older. In BA-R7-2 an older test has the fault, and a new test repeats it. BA-R7-3 and QA-R7-1 are defaults that the requirements now state and no test checks.
- **The expected values are right.** I wrote A (with exact fractions), B and C from the written task alone, and so did all four reviewers. Every version passes 20 of 20, 25 of 25 and 25 of 25.
- **Why BA-R7-1 is major:** throwing away invented numbers is point 3 of the task. Without it, the guests read an invented price, and the page says "Passed without help". Only the business analyst found it. I reproduced it in the browser.
- **Severities that differed:** QA called PO-R7-1 minor, and the business analyst and QA called BA-R7-2 minor. Both are major by our definition, because a right answer is refused. It makes no exception for a rare way of writing or for a clear message, and AR-R6-2 was judged in the same way. In favour of minor: few learners will write either, and the message of BA-R7-2 shows both texts.
- **Rejected:** nothing. Reports of the same fault were merged. The product owner also saw BA-R7-3 but didn't report it as a defect, because the mistake is contrived. It stays as minor, because requirement 6 states this default.

R7 in a number means that the defect was found in this retest.

### New defects

#### BA-R7-1: Project A passes although the front desk never checks the writer's text

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a: tests.py (the tests of TODO 4), mutants.json and starter.py (comment of `handle`); content/lessons/101/projects.yaml, fourth hint of project-a
- **Steps:** In `handle`, replace `draft(message, facts[topic], write)` with `write(message, facts[topic])`. Press Check, then Run. Separately, use `draft(message, facts[topic], write, 1)`, so that there is only one try.
- **Expected:** Both fail. The task says "throw away each draft with an invented number", and `draft` has three tries.
- **Actual:** 20 of 20 tests pass both times. For the first version the page says "Passed without help". Run answers "When does breakfast start?" with "Breakfast is from 7 to 10. Members of our club pay only 5 euros."
- **Cause:** In the tests, every writer whose answer is looked at makes no mistake. test_score uses one that does, but it compares only the topics. The mistake in mutants.json changes `draft` and not `handle`. The fourth hint even says "Call `write` only then".
- **Proposed fix:** With `writer = Writer(wrong=2)`, `handle("When does breakfast start?", learn(PRACTICE), writer)` must give an answer with "lovely" and without "5 euros", after 3 calls. I ran it: the solution and my own version pass, and both wrong versions fail. Add both to mutants.json. Write "Call `draft` only then" in the hint.

#### AR-R7-1: s1-break refuses a right solution, because a new test checks a rule that the task doesn't state (also found by QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/s1-break/tests.py (test_no_common_word); content/lessons/101/1-rules.yaml, body of s1-break
- **Steps:** In the solution, replace the last line of `reply` with a loop: `for rule in fitting:`, `if not any(rule[0] < other[0] for other in fitting):`, `return rule[1]`. A rule then gives way only to a fitting rule that has all its words and more. Press Run, then Check.
- **Expected:** It passes, or the task says that the number of words decides. The task says only: "If two rules are equally exact, the one that comes first wins."
- **Actual:** Run gives the right answer to all three questions. Check says "6 of 7 tests passed" and "Got: ('one', 'two')". With the tests of c7a7ffe, 6 of 6 pass.
- **Cause:** The test compares two rules without a common word. That more words means more exact stands only in the hints, and opening a hint counts as help. In its favour, the name of the failed test does state the rule.
- **Proposed fix:** Say it in the task: "The rule with more words is the more exact one. If two rules have equally many, the one that comes first wins." The test can then stay. Otherwise remove the test and add this version to accepted.json.

#### PO-R7-1: Project A refuses a call of the writer with named arguments (also found by QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a/tests.py, test_mixed_messages, `lambda text, fact: ...`
- **Steps:** In `draft` of the solution, write `write(message=message, fact=fact)`. Press Check.
- **Expected:** It passes. The starter says "Ask write(message, fact) for a text", and `Writer` in front_desk.py has these two names.
- **Actual:** 19 of 20 tests pass. "Line 43: TypeError: test_mixed_messages.<locals>.<lambda>() got an unexpected keyword argument 'message'". The learner can't see this code. With the tests of c7a7ffe, 18 of 18 pass.
- **Cause:** The writer in the new test calls its first parameter `text`.
- **Proposed fix:** `lambda message, fact: f"You asked: {message} {fact}"`. I ran it: the solution, my own version and the named call pass, and `draft("", ...)` still fails. Add the named call to an accepted.json for Project A.

#### BA-R7-2: Projects B and C refuse a reason that starts with a capital letter (also found by QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b/tests.py and project-c/tests.py: test_why and test_mixed_reasons
- **Steps:** In `decide` of the solution, write `{name.capitalize()}` in each reason. Press Check.
- **Expected:** It passes. Requirement 3: "`why` is a short text that names the measurement behind the decision."
- **Actual:** 23 of 25 tests pass in both. "the reason must name heat. Got: {'action': 'stop', 'by': 'rule', 'why': 'Heat is 101, and the limit is 100'}".
- **Cause:** Both tests look for the name in small letters only.
- **Proposed fix:** Compare with `str(got.get("why")).lower()` in both tests. I ran it: this version then passes in both projects. Add it to accepted.json.

#### BA-R7-3: Projects B and C don't test the default prices of `best_margin`

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_cost_defaults) and mutants.json
- **Steps:** In the first line of `best_margin`, change `prices=PRICES` to `prices={"breakdown": 0, "repair": 1, "person": 0}`. Press Check.
- **Expected:** It fails. Requirement 6 states `prices=PRICES`.
- **Actual:** 25 of 25 tests pass in both.
- **Cause:** The only call without prices expects the margin 0, and these other prices give 0 as well.
- **Why minor:** the mistake is an unlikely one.
- **Proposed fix:** `best_margin(MODEL, [(_reading(49, 0), True)], [0, 2], WIDE)` must be 2. I ran it: the solutions and my own versions pass, and this version fails. Add it to mutants.json.

#### QA-R7-1: Projects B and C pass with another default margin in `report` and `cost`

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_real, test_cost_defaults) and mutants.json
- **Steps:** Change the default margin of `report` and `cost` to 1 in B and to 2 in C. Press Check.
- **Expected:** It fails. Requirements 4 and 5 state 0.5 in B and 1 in C.
- **Actual:** 25 of 25 tests pass in both, also with only one of the two functions changed.
- **Cause:** No unseen reading lies between the two margins. The mistake in mutants.json uses 0, which is caught.
- **Why minor:** the results for the project's own readings stay the same.
- **Proposed fix:** A model for the first measurement and two healthy readings, one just inside the default margin and one exactly at it. B: line 5, readings 5.4 and 5.5, asked 0.5 and cost 170. C: line 50, readings 50.9 and 51, asked 0.5 and cost 325. The second measurement is 1. I ran it: the solutions and my own versions pass, and each change fails. Add them to mutants.json.

### The 5 defects that were open

All checked by the lead, and by all four reviewers.

| Defect | Evidence that it is fixed |
|---|---|
| QA-R6-1 | Votes not added, and `max` for `sum`: 18 of 20 each. test_mixed_topics and test_mixed_messages fail |
| AR-R6-2 | The requirements state all defaults. My own B and C, with exactly these first lines, pass 25 of 25, and the last lines of the starter run without an error |
| BA-R6-1 | All four wrong reasons: 24 of 25 in B and in C. test_mixed_reasons fails |
| AR-R6-1 | 24 of 25 in B and in C. test_close fails |
| QA-R6-2 | 19 of 20. test_mixed_messages fails |

The 53 defects that were closed earlier weren't repeated one by one. The checks below cover them in part.

### What was run in the fourth retest

| Check | By | Result |
|---|---|---|
| Unit tests and types | Lead | 136 of 136, no type errors |
| check:content | Lead | 130 exercises, 635 deliberate mistakes, 217 right answers in other words, 0 problems |
| Browser check, Chromium, all 22 journeys | QA | All passed in one run. I read its log: 271 checks, no FAIL |
| Main path in Firefox and WebKit | Lead | 59 of 59 and 58 of 58 |
| Own versions of A, B and C, from the written task | Lead, all reviewers | 20 of 20, 25 of 25 and 25 of 25 |
| Automatic small changes to the solutions | QA | 193 in A, 260 in B, 254 in C and 490 in the 8 other changed tasks. The only survivor in B and C that breaks a requirement is QA-R7-1 |
| 20 learners at once, 100 saves | Architect | 0 failures |
| Server killed while saving | Architect | None of 359 confirmed saves was lost |

### Areas in the fourth retest

| Area | Status | Evidence |
|---|---|---|
| Facts and answer keys | PASS | Business analyst. No fact, question or key changed |
| Requirements traced to evidence | FAIL | BA-R7-1, BA-R7-3, QA-R7-1 |
| Requirement drift | PASS | projects.yaml changed only in its defaults and its lists of tests |
| Expected values of the generated tests | PASS | Lead and all reviewers, with their own programs. The skipped cases are exact ties |
| Wording and clarity | FAIL | AR-R7-1: the task leaves out the rule that a test checks |
| UX, navigation, responsive | PASS | Product owner. All 11 pages at four widths, down to 320 pixels. Back and forward weren't repeated |
| Accessibility | PASS | axe-core found no contrast or name problems. It lists three older points outside this change, which nobody looked into. Screen reader and a full lesson by keyboard: NOT TESTED |
| Compatibility | PASS | Chromium, Firefox and WebKit. Safari and real phones: NOT TESTED |
| API, security, load, recovery | PASS | Architect. The server's code is unchanged. PostgreSQL: NOT TESTED |
| Exercise tests accept right answers | FAIL | AR-R7-1, PO-R7-1, BA-R7-2 |
| Exercise tests refuse wrong answers | FAIL | BA-R7-1, BA-R7-3, QA-R7-1 |
| False success messages | FAIL | BA-R7-1: "Passed without help" for a front desk that sends invented prices |
| Deployment | NOT TESTED | The build in the repository starts and works. Render was left alone |

### Before the fifth retest

Fix the four major defects first. Two of them were made by new tests, so check each new test in both directions before it is committed: a wrong solution must fail, and a right solution that is written differently must pass. Projects A, B and C have no accepted.json. Give each one, with the refused versions above. s1-break has one already. For each new test, find the sentence in the task that states what it checks. If there is none outside the hints, add the sentence or drop the test.

## Round 4, fifth retest

2026-12-23, on commit ca22920, which fixes the 6 defects that the fourth retest found. **Verdict then: FAIL**, because one major defect was open. The text describes that commit. The status lines are those of the [sixth retest](#round-4-sixth-retest).

- **Fixed:** all 6. I repeated the steps of each one, in the test harness and in Chromium.
- **New:** 3 defects, 1 major and 2 minor. All three are older gaps in the tests. This commit didn't cause them.
- **No right solution is refused** among those that were tried. The reviewers wrote A, B and C from the written task in other styles, and changed the solutions in many ways.
- **Why QA-R8-1 is major:** the reviewers disagreed. QA called it major, and the business analyst and the product owner minor. The reasons for minor are fair: the starter has `numbers_in`, and the third hint gives the right comparison. But throwing away invented numbers is point 3 of the task, guests read a wrong price, and the page says "Passed without help". BA-R7-1 had the same effect and was major. The mistake isn't far-fetched either: s4-check in Section 4 has a test for looking up a number as text inside other text.
- **Merged:** the business analyst (counting), the product owner (text inside text, numbers from the message) and QA (all three) found the same gap.
- **Rejected:** nothing. The reviewers also saw a few contrived programs pass, such as a margin of 0.45 for 0.5, and didn't report them as defects.

R8 in a number means that the defect was found in this retest.

### New defects

#### QA-R8-1: Project A passes although `draft` lets invented numbers through (also found by BA, PO)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a: tests.py (the tests of TODO 3, and test_checked_answer) and mutants.json
- **Steps:** In `draft` of the solution, replace `if numbers_in(text) <= numbers_in(fact):` with one of these, and press Check:
  - (a) `if all(n in fact for n in re.findall(r'\d+(?:\.\d+)?', text)):` finds the 2 in "12"
  - (b) `if len(numbers_in(text)) <= len(numbers_in(fact)):` only counts the numbers
  - (c) `if numbers_in(text) <= numbers_in(fact) | numbers_in(message):` also allows the numbers of the guest
- **Expected:** Each one fails. The task says "throw away each draft with an invented number", and the starter says "Return the first text whose numbers are all in the fact."
- **Actual:** "21 of 21 tests passed" and "Passed without help" each time. With (a) and (b), `handle` passes on "Parking costs 2 euros a night.", although the fact says 12. With (b) and (c), it passes on "Yes! Breakfast is from 7 to 11.", although the fact says 7 to 10. Even `if 5.0 not in numbers_in(text):` passes.
- **Cause:** Every bad draft in the tests is the whole fact plus "5 euros". So it always has one number too many, and the 5 is never part of a number in the fact or in the message. No draft has a wrong number in place of the right one.
- **Proposed fix:** A test for TODO 3 with two cases. For "How much is parking?", the first draft is "Parking costs 2 euros a night." For "Is breakfast until 11?", it is "Breakfast is from 7 to 11." The second draft is the fact plus " Enjoy!", and `draft` must return it. The writer in the test must call its parameters `message` and `fact`. I ran it: (a), (b), (c) and the check for 5 fail. The solution and five other right versions pass. Add (a), (b) and (c) to mutants.json.

#### BA-R8-1: Project A passes although `handle` leaves out `topic` for rules and people

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/101/exercises/project-a: tests.py (the tests of TODO 4) and mutants.json
- **Steps:** In `handle` of the solution, leave `"topic"` out of the results by a rule and by a person. Press Check.
- **Expected:** It fails. The starter gives the result as `{"by": ..., "topic": the topic or None, "answer": the text or None}`.
- **Actual:** "21 of 21 tests passed" and "Passed without help".
- **Cause:** The tests read `topic` only when the model answers.
- **Why minor:** the project itself reads `topic` only then, so nothing goes wrong in it.
- **Proposed fix:** For one question each for a rule, the model and a person, check that `{"by", "topic", "answer"} <= set(got)`. Allow more keys, and don't check the value of `topic` for a rule or a person, because the task leaves both open. I ran it: the solution passes, and the version without `topic` fails. Add that version to mutants.json.

#### AR-R8-1: Projects B and C pass when `why` lists all the measurements and not the one that decided

**Severity:** minor. **Status:** fixed, for a stop and for a missing value, as described here. The other two outcomes are BA-R9-1.

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_why, test_mixed_reasons) and mutants.json; content/lessons/101/projects.yaml, step "Give a reason"
- **Steps:** In `decide` of the solution, set `names = " or ".join(limits)`. Give the reason `f"{names} is above its limit"` for each stop, and `f"{names} is missing"` for each missing value. Press Check.
- **Expected:** It fails. Requirement 3: "`why` is a short text that names the measurement behind the decision."
- **Actual:** 27 of 27 tests pass in both. In B, the reason is "shaking or heat is above its limit" for `{"shaking": 12.5, "heat": 70}` and also for `{"shaking": 3.1, "heat": 94}`.
- **Cause:** Both tests only look for the right name somewhere in the text.
- **Why minor:** the decision itself is right. BA-R6-1 was judged in the same way.
- **Proposed fix:** A test that another cause gives another reason: `_reading(101, 1)` against `_reading(1, 101)`, and `_reading(None, 1)` against `_reading(1, None)`. I ran it in B and C: the solutions, reasons with a capital letter and reasons that are only the name pass 28 of 28, and the wrong version fails. Add the test to the step "Give a reason", and the mistake to mutants.json.

### The 6 defects that were open

All checked by the lead, and by all four reviewers.

| Defect | Evidence that it is fixed |
|---|---|
| BA-R7-1 | No check, and only one try: 20 of 21 each. test_checked_answer fails. The hint says "Call `draft` only then" |
| AR-R7-1 | The task now states the rule: "The rule with more words is the more exact one." The version from the report still gets 6 of 7, which is now right. The solution and a version with a loop get 7 of 7 |
| PO-R7-1 | `write(message=message, fact=fact)`, in either order: 21 of 21 |
| BA-R7-2 | Reasons with a capital letter: 27 of 27 in B and in C |
| BA-R7-3 | 26 of 27 in B and in C. test_cost_default_margin fails |
| QA-R7-1 | `report` alone and `cost` alone: 26 of 27 each, in B and in C |

The 58 defects that were closed earlier weren't repeated one by one. The checks below cover them in part.

### What was run in the fifth retest

| Check | By | Result |
|---|---|---|
| Unit tests and types | Lead | 136 of 136, no type errors |
| check:content | Lead | 130 exercises, 643 deliberate mistakes, 220 right answers in other words, 0 problems |
| The same check with the old tests of A, B and C | QA | 13 FAIL lines, so the new entries guard the fixes |
| Browser check, Chromium, all 22 journeys | QA | 13 passed in the full run. 9 stopped after 60 seconds of waiting, on a busy machine. Repeated one at a time, all 9 passed. I read both logs |
| Main path in Firefox and WebKit | Lead | 59 of 59 and 58 of 58 |
| Own versions of A, B and C, from the written task | All reviewers | 21 of 21, 27 of 27 and 27 of 27. I ran those of QA and the architect again |
| Automatic small changes to the solutions | Business analyst, architect, QA | No survivor in B or C breaks a requirement. In A, one does: BA-R8-1. The wrong checks of QA-R8-1 and the reasons of AR-R8-1 were written by hand |
| 20 learners at once, 100 saves | Architect | 0 failures |
| Server killed while saving | Architect | None of 235 confirmed saves was lost |

### Areas in the fifth retest

| Area | Status | Evidence |
|---|---|---|
| Facts and answer keys | PASS | Business analyst. No fact, question or key changed |
| Requirements traced to evidence | FAIL | QA-R8-1, BA-R8-1, AR-R8-1 |
| Requirement drift | PASS | Only the rule in s1-break, two hints and the lists of tests changed |
| Wording and clarity | PASS | Product owner read all the changes |
| UX, navigation, responsive | PASS | Product owner. All 11 pages at four widths, down to 320 pixels, and back and forward |
| Accessibility | PASS | axe-core found no contrast or name problems. The product owner looked into its three older points: the editor can be left by keyboard, and the other two are advice. Screen reader: NOT TESTED |
| Compatibility | PASS | Chromium, Firefox and WebKit. Safari and real phones: NOT TESTED |
| API, security, load, recovery | PASS | Architect. The server's code is unchanged. PostgreSQL: NOT TESTED |
| Exercise tests accept right answers | PASS | Lead and all reviewers |
| Exercise tests refuse wrong answers | FAIL | QA-R8-1, BA-R8-1, AR-R8-1 |
| False success messages | FAIL | QA-R8-1: "Passed without help" for a front desk that sends wrong prices |
| Deployment | NOT TESTED | The build in the repository starts and works. Render was left alone |

### Before the sixth retest

Add the three tests and their mistakes to mutants.json. All three were tried in both directions, as described above. Then run check:content, which also checks the small steps of B and C.

## Round 4, sixth retest

2026-12-23, on commit 6cd5b9d, which fixes the 3 defects that the fifth retest found. **Verdict: PASS.** No critical or major defect is open.

- **Fixed:** all 3. I repeated the steps of each one, in the test harness and in Chromium.
- **New:** 2 minor defects. Both are older gaps in the tests, next to the ones that were just closed. This commit didn't cause them.
- **No right solution is refused** among those that were tried.
- **AR-R8-1:** QA still called it open, because the same mistake passes in the other two outcomes. The steps in that defect now fail, so it is closed, and the rest has its own number, BA-R9-1. All four reviewers found that rest.
- **Why QA-R9-1 is minor, although QA-R8-1 was major:** the effect is the same, a wrong number that reaches a guest. But the natural slips now fail: numbers as text, counting, the guest's numbers, and a check against `FACTS` alone (19 of 22). What still passes is code that few people would write. Only QA reported it. The business analyst saw a related program, in which only the last number counts, and left it out as contrived. The case proposed below catches that one too.
- **Rejected:** nothing. The business analyst, the product owner and the architect mention one more contrived program and don't report it as a defect: a separate return, only for a known topic without a fact, that leaves out `topic`. I agree.

R9 in a number means that the defect was found in this retest.

### New defects

#### BA-R9-1: Projects B and C pass when `why` lists all the measurements for a close call or for the model's decision (also found by PO, AR, QA)

**Severity:** minor. **Status:** fixed after that verdict, and confirmed in the [review of the new design](#round-4-review-of-the-new-design).

- **Where:** content/lessons/101/exercises/project-b and project-c: tests.py (test_other_why, test_why, test_mixed_reasons) and mutants.json
- **Steps:** In `decide` of the solution, give the close call the reason `" or ".join(limits) + " is close to the line"`, and the model's decision the reason `" or ".join(limits) + " decided"`. Press Check.
- **Expected:** It fails. Requirement 3: "`why` is a short text that names the measurement behind the decision." The step "Give a reason" adds "for each of the four outcomes". The model looks at one measurement only.
- **Actual:** "28 of 28 tests passed" and "Passed without help" in both. Each change alone also passes. So does one text for all four outcomes that only prints the reading and the limits.
- **Cause:** test_other_why compares two causes only for a stop and for a missing value. For the other outcomes, the tests only look for the right name somewhere in the text.
- **Why minor:** the decision, the report and the costs are right. AR-R8-1 was judged in the same way.
- **Proposed fix:** In test_other_why, for each value in (30, 51, 70), call `_decide(_reading(value, value), model={"name": name, "line": 50})` for both measurements, and require two different reasons. I ran it in B and C: all four wrong versions get 27 of 28. The solution, reasons that are only the name, reasons in capitals, reasons that also print the whole reading, and reasons that list only the measurements at fault get 28 of 28. Add both mistakes to mutants.json.

#### QA-R9-1: Project A accepts a wrong number that comes from a fact on another topic, or that lies between two numbers of the fact

**Severity:** minor. **Status:** fixed after that verdict, and confirmed in the [review of the new design](#round-4-review-of-the-new-design).

- **Where:** content/lessons/101/exercises/project-a: tests.py (test_invented) and mutants.json
- **Steps:** In `draft` of the solution, replace the check with `if numbers_in(text) <= numbers_in(fact) | numbers_in(str(FACTS)):`. Press Check.
- **Expected:** It fails. The starter says: "Return the first text whose numbers are all in the fact."
- **Actual:** "22 of 22 tests passed" and "Passed without help". A draft with "Breakfast is from 8 to 10." gets through, because the fact about the pool holds an 8. Two other checks also pass 22 of 22: one that allows everything between the smallest and the largest number of the fact, and one that looks only at the last number in the text.
- **Cause:** No wrong number in test_invented appears in another fact of the hotel or lies between the numbers of its own fact. No bad draft ends with a right number after a wrong one.
- **Proposed fix:** Add one case to test_invented: `("When is breakfast?", "Breakfast is from 7 to 10.", "Breakfast is from 8 to 10.")`. I ran it: the three wrong versions get 21 of 22. The solution and four other right versions get 22 of 22. Add the first mistake to mutants.json.

### The 3 defects that were open

All checked by the lead, and by all four reviewers.

| Defect | Evidence that it is fixed |
|---|---|
| QA-R8-1 | (a), (b), (c) and the check for 5: 21 of 22 each. test_invented fails, and its message shows the fact and the bad draft. (a), (b) and (c) also in Chromium |
| BA-R8-1 | Without `topic` for a rule, for a person, or for both: 21 of 22 each. test_order fails |
| AR-R8-1 | The reason for a stop, for a missing value, or for both: 27 of 28 each, in B and in C. test_other_why fails |

The 64 defects that were closed earlier weren't repeated one by one. The checks below cover them in part.

### What was run in the sixth retest

| Check | By | Result |
|---|---|---|
| Unit tests and types | Lead | 136 of 136, no type errors |
| check:content | Lead | 130 exercises, 652 deliberate mistakes, 220 right answers in other words, 0 problems |
| The same check with the old tests of A, B and C | QA | 8 of the 9 new mistakes aren't noticed, so those entries guard the fixes. The old tests already caught the ninth, "one number of the fact is enough" |
| Browser check, Chromium | QA | 258 ok and 1 failure: projectsAndEvaluation waited 60 seconds for s4-check on a busy machine. Repeated alone, it passed. I read both logs |
| Main path in Firefox and WebKit | Lead | 59 of 59 and 58 of 58 |
| Own versions of A, B and C, from the written task | Product owner, QA | 22 of 22, 28 of 28 and 28 of 28. I ran those of QA again |
| Automatic small changes to the solutions | Architect, QA | No survivor breaks a requirement. BA-R9-1 and QA-R9-1 were written by hand. The architect's run of the other exercises was cut off during eval-b-debug. QA's run covered all of them |
| 20 learners at once, 100 saves | Architect | 0 failures |
| Server killed while saving | Architect | None of 406 confirmed saves was lost |

### Areas in the sixth retest

| Area | Status | Evidence |
|---|---|---|
| Facts and answer keys | PASS | Business analyst. No fact, question or key changed |
| Requirements traced to evidence | PASS, 2 minor defects | BA-R9-1, QA-R9-1. Every other requirement of the projects that was tried is tested |
| Requirement drift | PASS | Only tests, mutants.json, two lists of tests and this report changed |
| Wording and clarity | PASS | Product owner read the new test names and messages |
| UX, navigation, responsive | PASS | Product owner. All 11 pages at four widths, down to 320 pixels, and back and forward |
| Accessibility | PASS | axe-core found no contrast or name problems, and the three known points that were accepted before. Screen reader and a whole lesson by keyboard: NOT TESTED |
| Compatibility | PASS | Chromium, Firefox and WebKit. Safari and real phones: NOT TESTED |
| API, security, load, recovery | PASS | Architect. The server's code is unchanged. PostgreSQL: NOT TESTED |
| Exercise tests accept right answers | PASS | Lead and all reviewers |
| Exercise tests refuse wrong answers | PASS, 2 minor defects | BA-R9-1, QA-R9-1 |
| Deployment | NOT TESTED | The build in the repository starts and holds the new tests. Render was left alone |

### What is left to do

Fix both minor defects, or write here why not. Each fix is a few lines in the tests and was tried in both directions. Run check:content afterwards.

## Round 4, review of the new design

2026-12-25, on commit 31be693, a new design for the whole site. The user had said: "UI UX is not good. Content is not readable. Need advanced UI UX like top saas". The lesson's content didn't change. **Verdict: PASS.** No critical or major defect is open.

- **Is the complaint answered? Yes.** I looked at ten pages in screenshots: all five widths in at least one theme, and 1440 and 390 pixels most closely. Text is large, with short lines. Headings, spacing and the main button are clear, and the pages share one style. No page scrolls sideways, in 100 combinations of page, width and theme. All four reviewers came to the same judgement.
- **What still doesn't fit:** the top bar on phones (PO-D-1), the evaluation page (PO-D-2, QA-D4) and the marks in the steps menu (QA-D1, QA-D2). Start with these.
- **Fixed:** BA-R9-1 and QA-R9-1.
- **New:** 11 minor defects, merged from 23 findings. I reproduced all of them. None is in the lesson's content.

### Decisions of the lead

- **PO-D-1, major to minor.** The product owner called it major, the other three minor. The words are cut but can be guessed, every link works, and no work is lost: in my run, the work came through when the connection was back. In the review of Lesson 1, a missing or wrong saving status was also judged minor (AR-6 there). It is the most important of the eleven, because the warning "not synced" can disappear completely.
- **The steps menu is two defects.** The product owner and the architect reported one. A step that is missing from the list (QA-D1) and a wrong mark (QA-D2) have different causes.
- **QA-D4, a smaller claim.** The focused Run button is about three quarters covered in my run, and not almost completely.
- **Rejected:** nothing.
- **Seen, but not a defect of this change:** between 721 and about 1,050 pixels, the table on Progress is wider than its frame and scrolls inside it. At 768 pixels, "Next review" and "More practice" are out of sight at first. The old design had the same minimum width. Showing the cards up to a larger width would help.

### New defects

#### PO-D-1: On phones the top bar cuts off its own words, and the warning that work isn't saved (also BA-D1-3, AR-R10-1, QA-D5)

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** app/globals.css, `.top nav a`; components/Frame.tsx
- **Steps:** (1) Open any page at 320 pixels without an account. (2) At 390 pixels, sign in as maria.schneider, open Section 1, lose the connection and press "Lock in my prediction".
- **Expected:** "Today", "Progress" and "Sign in" can be read, and so can the warning. The old bar wrapped onto a second line.
- **Actual:** (1) "Tod…", "Progre…", "Sign …" on every page. (2) "To…", "Prog…", "maria.schneider: n…". Nothing else on the page says that the work isn't in the database. A guest sees "Not saved to the …". At 360 pixels, the name maria.lopez2 is enough to cut all three. At 320 pixels, the number of due reviews is cut off too.
- **Evidence:** visible and needed width as a guest at 320: Today 61 of 63, Progress 80 of 82, Sign in 66 of 68. In case 2: 50 of 63, 64 of 82, 163 of 222.
- **Cause:** all the links shrink together and hide what doesn't fit.
- **Proposed fix:** don't let Today and Progress shrink, and use less padding below 360 pixels. On phones, show a short status that always fits, such as "Not saved", in place of the name. Check at 320, 360 and 390 pixels that nothing is cut, as a guest, signed in and offline.

#### PO-D-2: In the evaluation, the main buttons stand outside the text column, and the boxes are wider than their headings (also BA-D1-2, QA-D6)

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** app/globals.css (`.lesson main > *`, `.exam > *`, `.step`); components/Evaluation.tsx
- **Steps:** Open /lessons/101/evaluation at 1440 pixels. Start, submit, and press "See my result".
- **Expected:** Buttons, headings and boxes share the edges of the text column, as in the sections.
- **Actual:** The text starts at 508 pixels. "Start the evaluation", "Submit", "See my result" and "Start the other version" start at 336, near the menu. The boxes under "Explain" and "Questions" go from 452 to 1284, and their headings from 508 to 1228. On the start page the grey menu ends before the bottom of the window.
- **Cause:** `margin-inline: auto` doesn't centre an inline-block button. `.step` has the same weight as `.exam > *` and comes later, so its 52rem wins.
- **Proposed fix:** Put each button into `<p className="actions">`. Add `.exam > .step { max-width: 45rem }`, and a minimum height for `.lesson`.

#### QA-D1: The steps menu leaves out every written answer, so it doesn't match the count (also in PO-D-3 and AR-R10-2)

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** lib/outline.ts (`label`); components/LessonNav.tsx (`steps.filter((s) => s.label)`)
- **Steps:** In Section 1, answer only "In your own words" (s1-e) and save the marks. Look at the menu, and scroll to this step.
- **Expected:** Every step that counts is in the menu, gets its tick, and is marked while the learner is there.
- **Actual:** The count says 1/7, but there are 0 ticks, because the step isn't listed. While the learner is there, no step is marked. Also missing: s2-e to s6-e, practice-12, debug-6, projects-1 and projects-3. Projects says 0/4 and lists 3 steps.
- **Cause:** Written questions have no title, so their label is empty, and the menu drops them.
- **Proposed fix:** Give every step without a title a label from its text, as for a quiz. Check that each step that counts is in the menu.

#### QA-D2: A click in the steps menu can mark the step after the chosen one (also BA-D1-4, and in PO-D-3 and AR-R10-2)

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** components/LessonNav.tsx, `useStepInView`
- **Steps:** At 1440x900, open /lessons/101/2-examples and click "Three ways to learn" in the menu.
- **Expected:** This step is marked.
- **Actual:** The page goes to the right place, 16 pixels below the bar, but the menu marks the next step, "A shop trains a program with…". I clicked every entry in all nine parts: the "Go deeper" step is wrong in all six sections, and so are the three questions about the cause in the Debug lab (two of them at a height of 1200). The one for the third ticket marks nothing.
- **Cause:** The mark goes to the last step above a third of the window. After a short step, the next one is already above that line. The browser check clicks only the fourth entry, a long step.
- **Proposed fix:** Use a line just below the bar in place of a third of the window, or keep the clicked step marked until the learner scrolls. Let the check click every entry.

#### QA-D3: In high contrast, Today doesn't show which length of time is chosen (also BA-D1-5, PO-D-4, AR-R10-4)

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** app/globals.css, `.lengths label:has(:checked)`, `.lengths input` and the forced-colors rule
- **Steps:** Turn on forced colours and open /today.
- **Expected:** The chosen one of "30 minutes", "1 hour" and "2 hours" can be seen.
- **Actual:** All three look the same, with a light and with a dark system. Text and border have the same colour in all three.
- **Cause:** The radio button is invisible, and the choice is shown only by a background colour, which this mode replaces. The old design showed the radio buttons.
- **Proposed fix:** In the forced-colors rule add `.lengths label:has(:checked) { forced-color-adjust: none; background: Highlight; color: HighlightText; }`.

#### QA-D4: The clock of the evaluation covers headings and focused buttons

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** app/globals.css, `.clock` and `scroll-padding-top`
- **Steps:** Start the evaluation. (1) At 1440x900, scroll to "Questions (15%)". (2) At 320x640, go backwards with Shift+Tab to the Run button of a task.
- **Expected:** The text being read and the focused control can be seen.
- **Actual:** (1) Only "s (15%)" of the heading can be read. (2) About three quarters of the focused Run button is behind the clock.
- **Cause:** The clock floats over the text column, and the scroll padding counts only the top bar. The old clock floated too.
- **Proposed fix:** Put the clock where there is no text: in the top bar, or in a strip of its own on phones. Add its height to the scroll padding on this page.

#### PO-D-5: After Check in a long task, the failed tests are out of sight

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** components/CodeStep.tsx (list of tests); app/globals.css, `.bench`
- **Steps:** At 1440x900, open Project B, paste the solution with `<= margin` in place of `< margin - 1e-9`, scroll into the requirements and press Check.
- **Expected:** The learner sees at once what failed, or that there is more below.
- **Actual:** "23 of 29 tests passed" is on screen, and that part works at all four window sizes tried. But the first failed test is 528 pixels below the edge of the panel, after the passed ones. At 1366x650 the panel ends right below the count, and nothing shows that it can be scrolled.
- **Cause:** The editor keeps nearly the full height above the results, and the tests are listed in the order of the file.
- **Proposed fix:** List failed tests first and fold the passed ones. After Check, scroll the panel to the count.

#### BA-D1-1: The lesson speaks of "Section 4", but no page shows section numbers any more (also PO-D-6)

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** app/globals.css (`.parts`); components/Overview.tsx; components/LessonNav.tsx; app/lessons/[lesson]/[part]/page.tsx
- **Steps:** Open Project A: "This puts Sections 1, 2, 4 and 6 together." Look for Section 4 in the menu, on the overview, and at the top of the section.
- **Expected:** The number is shown where the learner chooses a section. The old overview was a numbered list.
- **Actual:** Only titles are shown. The overview has just "Start with Section 1" and "Start Section 1".
- **Cause:** Stops on a line replaced the list numbers. The label "Section 4" is in the data, but isn't shown.
- **Proposed fix:** Show `part.label` above the title of a section and on the overview.

#### AR-R10-3: The page for a wrong address ignores the chosen theme

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** app/ (no not-found.tsx)
- **Steps:** With a light system, choose dark. Open /lessons/999 or /nope/xyz. Then the other way round.
- **Expected:** The whole page has the chosen theme.
- **Actual:** A dark bar over a white page, and a light bar over a black page. The page says only "404 This page could not be found." and has no link of its own.
- **Cause:** It is the framework's default page, whose colours follow the system.
- **Proposed fix:** Add app/not-found.tsx in the site's design, with a link to Today, and add it to the theme check.

#### AR-R10-5: The colour for the browser's own bar doesn't follow the theme button

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** app/layout.tsx (`themeColor`); components/ThemeButton.tsx; lib/theme.ts
- **Steps:** With a light system, choose dark. Look at the `theme-color` elements.
- **Expected:** The active one is #0f1116.
- **Actual:** It stays #ffffff, and the other way round #0f1116. Read from the page, not seen on a real phone.
- **Cause:** Both elements depend only on the system's setting.
- **Proposed fix:** Set both to the chosen colour, in the button and in the start script.

#### QA-D7: Most new parts of the design can break without a failing check

**Severity:** minor. **Status:** fixed after the verdict, not retested by the reviewers.

- **Where:** scripts/check-browser.mjs, `layout`
- **Steps:** In a copy: remove the ticks, never fill the stops, drop the labels of the cards on Progress, set each progress bar to 0% and make the editor no longer sticky. Build it, and run the journeys `layout` and `reviews`.
- **Expected:** At least one check fails for each.
- **Actual:** I built this copy with all five faults and ran both journeys: 67 and 14 checks ok, "All browser checks passed".
- **Cause:** The new checks cover contrast, whether the theme is kept, and one link of the menu.
- **Proposed fix:** Add a check for each of the five, and one for the background in the first frame.

### The 2 defects that were open

| Defect | Evidence that it is fixed |
|---|---|
| BA-R9-1 | Lead, in the test harness. The wrong reason for a close call, for the model, for both, and one text for all outcomes: 28 of 29 each, in B and in C. test_other_model_why fails. The solution, reasons with only the name, and reasons in capitals: 29 of 29 |
| QA-R9-1 | Lead, in the test harness. Numbers of other facts, numbers between two numbers of the fact, and only the last number: 21 of 22 each. test_invented fails. The solution and three other right versions: 22 of 22 |

The 67 defects that were closed earlier weren't repeated one by one. The checks below cover them in part, and no file in content/ changed.

### What was run for the new design

| Check | By | Result |
|---|---|---|
| Unit tests and types | Lead | 136 of 136, no type errors |
| check:content | Lead | 130 exercises, 657 deliberate mistakes, 220 right answers in other words, 0 problems |
| Full browser check, Chromium | Product owner | 304 ok, "All browser checks passed". I read the log |
| The same check | QA | 9 failures at a load of 16. The 10 journeys concerned were repeated one at a time, and all passed. I read both logs |
| Main path in Firefox and WebKit | Business analyst, product owner, QA | All checks passed, 59 and 58. The architect ran Firefox. I read the logs |
| Ten pages at 1440, 1024, 768, 390 and 320 pixels, light and dark | Lead | No sideways scrolling |
| Every link of the steps menu, nine parts, two window heights | Lead | All land right. Marks: QA-D2 |
| Tab and Shift+Tab, three pages at 1440, 720 (200% zoom) and 390 | Lead | Nothing hidden by the bar |
| 20 learners at once, 100 saves | Architect | 0 failures |
| Server killed while saving | Architect | None of 441 confirmed saves was lost |

### Areas for the new design

| Area | Status | Evidence |
|---|---|---|
| Readability, hierarchy, spacing | PASS | Lead and all reviewers, from screenshots |
| Navigation | PASS, 3 minor defects | BA-D1-1, QA-D1, QA-D2 |
| Consistency | PASS, 2 minor defects | PO-D-2, AR-R10-3 |
| Phones | PASS, 1 minor defect | PO-D-1. The cards on Progress are readable at 390 and 320 pixels |
| Theme button | PASS, 2 minor defects | Lead: kept after a reload, one colour in the first 40 frames, follows the system without a choice. AR-R10-3, AR-R10-5 |
| Sticky header | PASS | Lead: links land 16 pixels below it, and it hides no focused element. The clock does: QA-D4 |
| Results beside a long task | PASS, 1 minor defect | PO-D-5 |
| Accessibility | PASS, 2 minor defects | QA-D3, QA-D4. axe-core (product owner) found no contrast or name problems. Reduced motion turns transitions off (architect, QA). Screen reader: NOT TESTED |
| Compatibility | PASS | Chromium, Firefox and WebKit. Safari and real phones: NOT TESTED |
| API, security, load, recovery | PASS | Architect. The server's code is unchanged. PostgreSQL: NOT TESTED |
| Facts and answer keys | PASS | Business analyst and product owner read the lesson. I read most of Sections 1 to 3 and only parts of the rest. No content changed |
| False test coverage | FAIL, minor | QA-D7 |
| Deployment | NOT TESTED | The existing build starts. Render was left alone |

### What is left to do

Fix the 11 minor defects, or write here why not. Begin with PO-D-1, because it hides a warning, and then PO-D-2, QA-D4, QA-D1 and QA-D2. Add the checks of QA-D7 in the same change, so that the fixes stay.
