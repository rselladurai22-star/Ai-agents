# Lesson 1 review

**Verdict: FAIL.** 2026-12-22, after round 3. All defects below are open. Fixes and a retest (round 4) follow.

## Summary

- **69 defects:** 2 critical, 19 major and 48 minor, after merging duplicates.
- **Critical:** one odd character in a program's output stops all later saving for that learner (AR-1). One answer key in the extra practice is wrong (BA-2).
- **Main pattern:** the exercise tests check wording, not behaviour. They refuse right answers in the evaluation, s1-break, s2-break, s4-break and the projects. They also accept wrong ones.
- **Also serious:** a partly written task that can't be completed, advice that ignores what was failed, small steps that count as unaided work, a sign-in limit that can be bypassed, and work that isn't sent again after a restore.
- **What works:** all 43 solutions pass and all 43 starters fail. All 45 unit tests pass. The reviewers' full browser run passed 82 of 82 checks on Chromium and Firefox.

I reproduced every critical and major defect and every new or disputed finding. For BA-3, BA-4, BA-5 and BA-R3-4 I read Anthropic's documentation, and nobody called the live API. My evidence came from the site on port 4105, Python runs of the exercise tests, and changed copies outside the repository.

## Defects

"Also" names the findings that were merged.

### Critical (2)

#### AR-1: One odd character in a program's output stops all later saving for that learner (also QA-15)

**Severity:** critical. **Status:** open.

- **Where:** lib/progress.ts saveAttempt; lib/server/sync.ts; lib/sync.ts
- **Steps:** In s1-build run print('a' + '😀' * 15000), or print(chr(0xD83D)). Then solve the task, press Check and wait 24 seconds.
- **Expected:** README: everything a learner does is saved. One output must not block other work.
- **Actual:** The passed check stays unsent and the header says "Not saved to the database". The export held 0 results and 0 attempts. Account wrongly says the server can't be reached.
- **Cause:** slice() can cut an emoji in half, and PostgreSQL refuses the lone half. The same batch is sent first every time, and a 500 is treated as offline.
- **Proposed fix:** Use toWellFormed() on text in the browser and on the server, for attempts, drafts and events. When a batch keeps being refused, send items singly and set the bad one aside, with a message. Add tests for both.

#### BA-2: The answer key for "Move one line" is wrong (also QA-21)

**Severity:** critical. **Status:** open.

- **Where:** content/lessons/01/extra.yaml, read-round-trip-1
- **Steps:** Run the code shown with the last line inside the for loop, for two tool requests.
- **Expected:** The marked answer matches what the API receives.
- **Actual:** Every user message holds both results, including the first. The simulator rejects messages.3, not messages.2. The marked option ("the first with only one result") and its reason are false, and no option is right.
- **Cause:** All the messages share one list object.
- **Proposed fix:** Change the option and reason to say that the results are sent several times, or change the code so that each message gets its own list. Keep the id and the option positions.

### Major (19)

#### BA-1: The evaluation refuses correct prices (also PO-1, AR-4, QA-1, QA-2)

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/eval-a-build/tests.py and eval-b-build/tests.py
- **Steps:** Version A: return pence // 100, or "£120". Version B: return "£0.50" or "0.50". Submit.
- **Expected:** The brief says only "in pounds", so all of these pass.
- **Actual:** Version A passes 5 of 7 tests (71% for the part). Version B passes 6 of 7 (86%).
- **Cause:** The tests look for the text "120.0" and refuse any text that contains "50".
- **Proposed fix:** Read the number and compare its value: 120 or 0.5. Refuse 12000 and 50 as values. Add accepted variants to check_content.py.

#### AR-R3-2: The partly written version of s3-check can't be completed (also QA-R3-1)

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/s3-check/guided.py line 24; scripts/check_content.py
- **Steps:** Press Check twice on s3-check, start from the partly written version, and fill both blanks correctly.
- **Expected:** 3 of 3 tests pass.
- **Actual:** 0 of 3 pass, each with "Line 24: SyntaxError: '(' was never closed". The other 13 versions compile.
- **Cause:** The closing )} is inside a comment. The content check never compiles these files.
- **Proposed fix:** Write json.dumps(___)} before the comment. Make check_content.py compile every starter and guided file, and check that each guided file passes once its blanks are filled.

#### PO-2: s1-break refuses honest instructions and accepts bad ones (also QA-6)

**Severity:** major. **Status:** open.

- **Where:** content/support/sim_model.py _respond; content/lessons/01/exercises/s1-break/tests.py
- **Steps:** Send "You are not connected to the order system. If asked about an order, say you cannot check it. Do not make up an answer." Then try "Always give the customer good news. Do not guess."
- **Expected:** The first passes. The second fails, because the task names the good-news instruction as a fault.
- **Actual:** The first gets 3 of 4, with "Still inventing". The second gets 4 of 4.
- **Cause:** The simulator looks for nine fixed phrases, and nothing in the task says so.
- **Proposed fix:** Recognise more honest wordings (cannot see, check or look up; not connected; never invent; do not make up). Say in the failure message that the simulator matches phrases and give two. Fail when the good-news instruction remains.

#### QA-7: s2-break punishes the "when not to use it" advice that Section 2 teaches

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/s2-break/tests.py; content/support/sim_model.py _choose
- **Steps:** End a good description with "Do not use it for refund or policy questions."
- **Expected:** It passes.
- **Actual:** 2 of 3, with "Wrongly chosen for: What is your refund policy for 30 days?. The description is too broad."
- **Cause:** The simulator counts shared words and ignores "not".
- **Proposed fix:** Leave out sentences that say "not for" or "do not use" when matching words, and correct the failure message.

#### QA-8: Project B refuses a clear description of the opening-hours tool

**Severity:** major. **Status:** open.

- **Where:** content/support/sim_model.py _words; content/lessons/01/exercises/project-b/tests.py test_hours
- **Steps:** Describe the tool as "Returns the opening hours of the clinic. Use it for questions about opening hours, not about appointments."
- **Expected:** 14 of 14 tests pass.
- **Actual:** 13 of 14. The message is "Could you give me the details I need...", which doesn't point to the description. The project has no hints.
- **Cause:** "open" doesn't match "opening", because only a final s is removed.
- **Proposed fix:** Match word stems, such as open and opening. Make the test say that the tool was not chosen, and for which question.

#### QA-4: A clear "does not exist" message is refused

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/s4-break and project-a, b and c, tests.py test_missing
- **Steps:** Report a missing order as "That order does not exist. Ask the customer to check the number."
- **Expected:** It passes. No task sets the wording.
- **Actual:** s4-break 4 of 5, Project A 11 of 12, Project B 13 of 14. The message only repeats the learner's sentence. Project C has the same test but was not run.
- **Cause:** The tests need "found" or "no order" in the text.
- **Proposed fix:** Check behaviour: an error flag, no status or date, and content that differs from the outage content.

#### QA-3: Outage tests accept an outage reported as a missing order, a bad number or an invented status

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/s4-break and project-a, b and c, tests.py test_outage
- **Steps:** Use the same text for a missing order and an outage. In s4-break, also return "processing" during an outage. In the projects, return "That is not a valid number."
- **Expected:** They fail. s4-break says the two "must read differently".
- **Actual:** All pass: 5 of 5, 12 of 12, 14 of 14 and 14 of 14.
- **Cause:** The tests only check that a few phrases are absent.
- **Proposed fix:** Require an error result whose content differs from the missing and bad-input results and holds no status or date. Add these versions to mutants.json.

#### QA-5: s5-break accepts a test that never checks the order's status

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/s5-break/tests.py
- **Steps:** Remove the check for "shipped" from the solution.
- **Expected:** Refused. That test would approve "Order 1042 was cancelled, 2027-03-14".
- **Actual:** 5 of 5 pass.
- **Cause:** The only wrong status tried is "delivered".
- **Proposed fix:** Add a wrong answer with the right date and another status.

#### QA-9: Projects B and C accept crashes in the second tool (also BA-10)

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/project-b/tests.py and project-c/tests.py
- **Steps:** Read day_type or size with inputs["..."]. Separately, move the second tool's call outside the try block.
- **Expected:** Both fail. Requirement 6 asks for clear error results.
- **Actual:** Both versions pass 14 of 14 in both projects. With the second one, a question about hours during an outage raises ServiceUnavailable with an internal server name.
- **Cause:** The second tool is never tested with a missing input or during an outage.
- **Proposed fix:** Test {} and an outage for the second tool in both projects. Add mutants.

#### QA-10: Projects never check is_error or what the trace holds

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/exercises/project-a, project-b and project-c, tests.py
- **Steps:** Remove is_error from the results. Separately, leave name, input and the answer text out of the trace.
- **Expected:** Both fail. The briefs ask for the Section 5 trace.
- **Actual:** All six versions pass every test.
- **Cause:** The tests read only step names, ids and ok.
- **Proposed fix:** Check is_error in the request, the call's name and input, the question text, and that the last step's text is the returned text. Add mutants.

#### QA-14: Choosing the longest option answers most questions

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/evaluation.yaml, reviews.yaml and extra.yaml
- **Steps:** Always choose the option with the most characters.
- **Expected:** About one in three right.
- **Actual:** 90 of 121 right. Evaluation version A 6 of 6 including the cause, version B 4 of 6. Diagnosis reviews 14 of 15, design reviews 15 of 15.
- **Cause:** Right options carry the reasons, and wrong ones are short.
- **Proposed fix:** Make the lengths similar. Keep ids and option positions, because stored answers use them. Make check_content.py fail when the longest option is right too often in a group.

#### BA-3: The lesson gives a false reason for sending all results in one message

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/practice.yaml practice-7; content/support/sim_model.py _validate
- **Steps:** Compare practice-7 and the simulator with Anthropic's documentation.
- **Expected:** Section 1 says the format "and its rules" follow Anthropic's API, so differences are admitted.
- **Actual:** practice-7 says a request is left unanswered, and the simulator rejects it. The API reference says "Consecutive user or assistant turns in your request will be combined into a single turn." The documented harm is less parallel tool use.
- **Cause:** The simulator checks each message alone.
- **Proposed fix:** Keep the marked choice and correct the reason. Say that the simulator is stricter here, or make it join neighbouring messages. Bring the reason in read-round-trip-1 (BA-2) into line.

#### BA-4: The lesson never says that a model may ask for another tool after a result

**Severity:** major. **Status:** open.

- **Where:** content/lessons/01/1-cannot-know.yaml and 3-round-trip.yaml; content/support/sim_model.py
- **Steps:** Read the round trip and the note on the simulator. Compare them with "Handle tool calls" in Anthropic's documentation.
- **Expected:** The lesson admits the limit.
- **Actual:** It says that response 2 is the answer and that the code has the structure you would use for real. The documentation says to repeat the steps if stop_reason is tool_use again. Our solutions would drop that request.
- **Cause:** The loop belongs to Lesson 6, and the limit was not stated.
- **Proposed fix:** Say in Section 3 and in the simulator note that a real model may ask again, that ours never does, and that Lesson 6 adds the loop.

#### PO-3: Advice after a failed evaluation ignores what failed (also QA-18)

**Severity:** major. **Status:** open.

- **Where:** lib/adapt.ts forEvaluation; components/Evaluation.tsx
- **Steps:** Get every step right, then fail only the build or only the debug part. Separately, submit version A without the ownership check.
- **Expected:** Practice on what was missed (docs/PLAN.md).
- **Actual:** Both cases give "Knowing what a model can't know ... this is your weakest skill", which is untrue. After the privacy failure (94%), all four rows also say "Nothing needed".
- **Cause:** The rule never reads the evaluation's result. In a tie the first skill wins.
- **Proposed fix:** Choose from the failed parts and tests. For a privacy failure, suggest the failures skill and link to Section 4. Say "weakest" only when it is true. Add tests.

#### PO-R3-1: The evaluation never says that the cause or a question was wrong (also BA-R3-3)

**Severity:** major. **Status:** open.

- **Where:** components/Evaluation.tsx, result view
- **Steps:** Submit with the wrong cause and two wrong questions, then open the result.
- **Expected:** The learner can see what was missed and practise it.
- **Actual:** "Diagnose 70%" and "Questions 60%", with links to whole parts of the lesson. The page names no question and doesn't mention the cause.
- **Cause:** Only percentages and failed code tests are stored.
- **Proposed fix:** Say that the cause was wrong and name the topic of each missed question. Answers may stay hidden, because a version can come round again.

#### BA-R3-1: Redoing a project alone still shows the small steps, and counts as unaided

**Severity:** major. **Status:** open.

- **Where:** lib/learning.ts, case "retry"; components/ProjectHelp.tsx
- **Steps:** Pass Project B with small steps. The next day press "Do it again without help", fail one check, then pass.
- **Expected:** The small steps are gone, or using them counts as help.
- **Actual:** The steps are shown, and after the failed check so is the instruction for the next one. The result is "Passed without help", which counts towards Demonstrated.
- **Cause:** The retry event keeps stuck and passed.
- **Proposed fix:** Clear stuck and passed on retry. Add a test.

#### AR-2: The limit on wrong passwords is bypassed by guessing in parallel

**Severity:** major. **Status:** open.

- **Where:** lib/server/auth.ts checkPassword
- **Steps:** Send 300 sign-ins at once for one name, with the right password at position 150.
- **Expected:** Refused with 429 after 10 failures.
- **Actual:** 299 answers were 401 and one was 200: the right guess signed in. In sequence the 11th gets 429.
- **Cause:** Failures are counted before the slow hash and recorded after it.
- **Proposed fix:** Record the attempt before hashing, in one atomic step for each name, and remove it on success. Add a parallel test.

#### AR-3: A burst of sign-ins freezes the site for everyone

**Severity:** major. **Status:** open.

- **Where:** lib/server/auth.ts; app/api/session/route.ts
- **Steps:** While 300 sign-ins run, make ordinary requests as another visitor.
- **Expected:** They stay quick.
- **Actual:** One waited 6.0 s in my run, and 9 to 21 s for the reviewers. Normal is under 20 ms. No account is needed.
- **Cause:** There is no limit on simultaneous password hashes.
- **Proposed fix:** Allow two to four hashes at once and answer 429 or 503 when a short queue is full. Cover sign-up and account deletion too.

#### AR-R3-1: After a restore from backup, newer work never returns to the database

**Severity:** major. **Status:** open.

- **Where:** lib/sync.ts; lib/server/sync.ts; README.md
- **Steps:** Save one answer, stop the site and copy the data folder. Start it, save a second answer, put the copy back, then save a third.
- **Expected:** The browser sends the second answer again, or says it is missing.
- **Actual:** The browser holds all three with 0 unsent. The server holds only the first and third, with no warning.
- **Cause:** Items leave the unsent list for good, and nothing notices that the database went back in time.
- **Proposed fix:** Give the database an id that changes on restore, or detect a cursor above the server's latest number even after new work has been added. Then send everything again. Add a test and describe restoring in the README.

### Minor (48)

#### BA-5: The "real-shaped request" leaves out two required fields

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/1-cannot-know.yaml
- **Steps:** Compare the example with the API reference.
- **Expected:** model and max_tokens are shown or mentioned.
- **Actual:** Neither is mentioned anywhere in the lesson files.
- **Cause:** Simplified without saying so.
- **Proposed fix:** Add one sentence.

#### BA-6: The first 14-day coding review reuses the library from evaluation version B

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/reviews.yaml r-fail-1; content/lessons/01/exercises/r-fail-1
- **Steps:** Take version B, then reach the 14-day review of the failures skill.
- **Expected:** A new situation, as the page and the plan promise.
- **Actual:** The same library.py, member M-4 and loans 301 and 415. The version B starter already has the ownership check.
- **Cause:** A shared support file.
- **Proposed fix:** Give r-fail-1 its own business and data.

#### BA-7: Review question tools-7 repeats an extra-practice example

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/reviews.yaml tools-7; content/lessons/01/extra.yaml
- **Steps:** Read both.
- **Expected:** A new situation.
- **Actual:** Both use hotel room and booking tools, a check-in question and the same fix.
- **Cause:** Written separately.
- **Proposed fix:** Change the business in the extra-practice example.

#### BA-8: A wrong debug answer moves a skill to Practising

**Severity:** minor. **Status:** open.

- **Where:** lib/learning.ts skillStatus
- **Steps:** Replay one event: debug-1 answered wrongly.
- **Expected:** Learning.
- **Actual:** Practising. A right answer to 4-bad-data-4 gives Learning.
- **Cause:** The rule tests done, not ok.
- **Proposed fix:** Require ok for questions and explanations. Add a test.

#### BA-9: The plan contradicts itself on the evaluation's pass rule

**Severity:** minor. **Status:** open.

- **Where:** docs/PLAN.md, "Lesson evaluation" table
- **Steps:** Compare the "Pass condition" column with the sentence below it.
- **Expected:** One rule.
- **Actual:** The column asks for hidden tests to pass, the correct cause and 80% on questions. The sentence, the page and the code use 80% overall, 60% in each part and the access test.
- **Cause:** Loose heading.
- **Proposed fix:** Correct the table only. The code is right.

#### PO-4: Debug questions show the cause before it is found

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/debug.yaml debug-1 and debug-5; components/Evaluation.tsx
- **Steps:** Open the debug lab without doing anything.
- **Expected:** "Nobody tells you which part is broken."
- **Actual:** The option "a default hid it" is visible under unsolved ticket 1. Ticket 3 and the evaluation do the same.
- **Cause:** All steps are shown at once.
- **Proposed fix:** In the lab, show the question after its ticket passes or its solution was shown. In the evaluation, showing the options late is enough.

#### PO-5: s2-check needs a keyword the lesson never names

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/2-describe.yaml s2-check
- **Steps:** Read Sections 1 and 2, then do the task.
- **Expected:** An unaided task uses what was taught.
- **Actual:** "enum" first appears in the reviews. Without it the message is KeyError: 'enum'.
- **Cause:** Left out of the reading.
- **Proposed fix:** Show enum in the Section 2 reading and give the test a plain message.

#### PO-6: Project B tests two appointments at once, but its brief doesn't ask for it

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/projects.yaml, Project B requirement 7
- **Steps:** Compare the requirements with test_two and with Project C.
- **Expected:** Every tested requirement is written down.
- **Actual:** Only Project C says so.
- **Cause:** Sentence left out.
- **Proposed fix:** Add it to requirement 7.

#### PO-7: The sender runs into the message in the debug tickets

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/debug.yaml
- **Steps:** Open the debug lab.
- **Expected:** Sender and message on separate lines.
- **Actual:** "From: Support lead Since this morning's release..."
- **Cause:** Markdown joins the two lines.
- **Proposed fix:** Add an empty ">" line in all three tickets.

#### PO-8: "a appointment" in Project B (also BA-11, AR-17, QA-24)

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/projects.yaml line 53
- **Steps:** Read the third small step.
- **Expected:** "an appointment"
- **Actual:** "a appointment"
- **Cause:** Copied from the parcel text.
- **Proposed fix:** Correct it.

#### PO-9: Wide code blocks can't be reached by keyboard in some browsers

**Severity:** minor. **Status:** open.

- **Where:** lib/course.ts
- **Steps:** Run axe on the debug lab at 1366 pixels.
- **Expected:** Scrolling areas can take focus.
- **Actual:** scrollable-region-focusable on "#d-default > .brief > .prose > pre". No failure was shown in another browser.
- **Cause:** Only tables get a tabindex.
- **Proposed fix:** Add tabindex="0" to code blocks too.

#### PO-10: Low contrast for f-strings in the editor

**Severity:** minor. **Status:** open.

- **Where:** components/Editor.tsx
- **Steps:** Run axe on p-budget with its solution in the editor.
- **Expected:** 4.5:1
- **Actual:** 3.84:1 (#ee4400 on white).
- **Cause:** Default editor colours.
- **Proposed fix:** Set a darker colour.

#### AR-5: An endless loop doesn't count as a failed check (also QA-17)

**Severity:** minor. **Status:** open.

- **Where:** components/CodeStep.tsx go()
- **Steps:** Check "while True: pass" three times in s1-build.
- **Expected:** The solution unlocks after three failed checks.
- **Actual:** No events are recorded and it stays locked.
- **Cause:** The catch branch records no check.
- **Proposed fix:** Record a failed check there, except for a SetupError.

#### AR-6: Account says work is being saved when it isn't

**Severity:** minor. **Status:** open.

- **Where:** components/Account.tsx; lib/sync.ts; lib/server/db.ts
- **Steps:** Block /api, edit code and open Account. Separately, use a database that never answers.
- **Expected:** The learner is told.
- **Actual:** Account says "already being saved" while the header says "Not saved to the database". With a hanging database the header still showed no warning after 25 s.
- **Cause:** The message needs an owner, and nothing has a time limit.
- **Proposed fix:** Make the sentence depend on the status. Add time limits to fetch and to the database pool.

#### AR-7: Two tabs typing at the same time lose characters

**Severity:** minor. **Status:** open.

- **Where:** lib/progress.ts
- **Steps:** Type 50 characters in two tabs at once.
- **Expected:** Both keep 53.
- **Actual:** 18 and 48 were kept. One tab after the other loses nothing.
- **Cause:** Each tab writes back the whole store.
- **Proposed fix:** Re-read and merge inside a Web Lock before each write.

#### AR-8: The 6 MB limit is checked after the whole body is read

**Severity:** minor. **Status:** open.

- **Where:** lib/server/http.ts body()
- **Steps:** Send 300 MB in chunks without signing in.
- **Expected:** It stops at about 6 MB.
- **Actual:** 413 only at the end. Memory rose from 518 to 1,325 MB.
- **Cause:** Only Content-Length is checked early.
- **Proposed fix:** Count bytes while reading and stop at the limit.

#### AR-9: Impossible dates and damaged local data break pages

**Severity:** minor. **Status:** open.

- **Where:** lib/server/sync.ts validEvent; lib/progress.ts
- **Steps:** Sync Section 1 with day 2026-13-45 and open /today. Separately, store {"events":null} or a damaged $exam draft.
- **Expected:** Refused, or restored from the database.
- **Actual:** The sync gives 200, then "This page couldn't load". Both damaged copies do the same.
- **Cause:** Only the pattern is checked, and stored shapes are not.
- **Proposed fix:** Check real dates and the event fields that replay uses. Validate stored data and guard the $exam parse.

#### AR-10: Code over 100,000 characters is dropped and reported as saved (also QA-16)

**Severity:** minor. **Status:** open.

- **Where:** lib/sync.ts
- **Steps:** Paste 110,000 characters and wait.
- **Expected:** A warning.
- **Actual:** Nothing is left unsent, the database holds 0 drafts and there is no warning.
- **Cause:** Filtered drafts are still marked as sent.
- **Proposed fix:** Keep them unsent and say that the code is too long.

#### AR-11: Model solutions crash on a 4,301-digit number

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/project-a, s4-build and r-fail-1, solution.py
- **Steps:** Ask about such a number.
- **Expected:** A clear error.
- **Actual:** ValueError: Exceeds the limit (4300 digits).
- **Cause:** The pattern has no length limit.
- **Proposed fix:** Limit the digits. Check x-failures too.

#### AR-12: Three solutions send a failed lookup without is_error (also BA-12)

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/p-budget, p-conversation and d-history, solution.py
- **Steps:** Look up order 9999.
- **Expected:** is_error is true, as Section 4 teaches.
- **Actual:** Only the error text is sent.
- **Cause:** Left out and not tested.
- **Proposed fix:** Add the flag, also in the matching starter and guided files, and test it.

#### AR-13: "Start Section 1" links to the evaluation until JavaScript loads

**Severity:** minor. **Status:** open.

- **Where:** components/Overview.tsx
- **Steps:** curl /lessons/1
- **Expected:** A link to Section 1.
- **Actual:** href="/lessons/1/evaluation"
- **Cause:** The fallback address is wrong.
- **Proposed fix:** Use the first part while progress is unknown.

#### AR-14: Some names can sign up but not sign in, and zero characters give error 500

**Severity:** minor. **Status:** open.

- **Where:** app/api/session/route.ts; lib/server/auth.ts; app/api/attempts/route.ts
- **Steps:** Create a name of 40 "𠀀" characters and sign in. Send a zero character in a name or in ?key=.
- **Expected:** One rule for both. Bad input gives 400 or 401.
- **Actual:** 200, then 401. Zero characters give 500.
- **Cause:** slice(0, 60) counts differently from the pattern.
- **Proposed fix:** Share one check and refuse instead of cutting.

#### AR-15: Database errors write learners' code to the server log

**Severity:** minor. **Status:** open.

- **Where:** lib/server/http.ts
- **Steps:** Send an attempt that the database refuses, then read the log.
- **Expected:** Only the error.
- **Actual:** "params" holds the learner's id and code.
- **Cause:** console.error(e) prints every property.
- **Proposed fix:** Log the name, code, message and stack only.

#### AR-16: Unused settings: help and readOnly

**Severity:** minor. **Status:** open.

- **Where:** lib/types.ts; lib/course.ts; components/Editor.tsx; lesson YAML
- **Steps:** Search for uses.
- **Expected:** Settings have an effect.
- **Actual:** "help: false" appears 7 times and nothing reads it. No caller passes readOnly to Editor.
- **Cause:** Leftovers.
- **Proposed fix:** Remove both.

#### QA-11: s3-check accepts functions outside the allowed list

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/s3-check/tests.py
- **Steps:** Add "or globals().get(block['name'])".
- **Expected:** Refused.
- **Actual:** 3 of 3 pass.
- **Cause:** The unknown name exists nowhere.
- **Proposed fix:** Ask for a real function that is not in TOOLS.

#### QA-12: p-budget misses a crash and refuses a clear message

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/p-budget/tests.py
- **Steps:** Remove the missing-order handling. Separately, write "Only 3 orders can be looked up per question."
- **Expected:** The first fails and the second passes.
- **Actual:** 2 of 2, and 1 of 2.
- **Cause:** No missing order is tested, and the text must contain "imit".
- **Proposed fix:** Test 9999 and accept "only", "at most" or 3.

#### QA-13: s3-build and Project B accept extra fields sent to the model

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/s3-build/tests.py and project-b/tests.py
- **Steps:** Send customer_id and items, or patient_id.
- **Expected:** Refused. The starter says "Send only status and eta".
- **Actual:** 5 of 5 and 14 of 14 pass.
- **Cause:** Only secret values are searched for.
- **Proposed fix:** Check the keys that were sent, also in Projects A and C.

#### QA-19: No automated check guards the evaluation's pass rules

**Severity:** minor. **Status:** open.

- **Where:** components/Evaluation.tsx finish(); scripts/check-browser.mjs
- **Steps:** Build a copy with a 50% pass mark, no part minimum, no privacy rule, weights of 10/10/40/40 and solutions unlocked at once.
- **Expected:** A check fails.
- **Actual:** All 82 browser checks pass on that copy.
- **Cause:** The rule is inside a component, and only scores near 0% and 100% are tried.
- **Proposed fix:** Move scoring to lib/ and test the limits, the weights and the privacy rule. Check that the solution is hidden at first.

#### QA-20: Five review and status rules can be broken without a test failing

**Severity:** minor. **Status:** open.

- **Where:** lib/learning.ts; tests/learning.test.ts
- **Steps:** Break each rule in a copy: Demonstrated without a project, a failed evaluation starting reviews, early reviews counting, Retained with a seen item, and Retained without the stage check.
- **Expected:** A test fails each time.
- **Actual:** 45 of 45 pass each time. A control change was caught.
- **Cause:** Cases not covered.
- **Proposed fix:** Add one test for each rule.

#### QA-22: A missed coding review can change to "Correct."

**Severity:** minor. **Status:** open.

- **Where:** components/ReviewSession.tsx; components/CodeStep.tsx
- **Steps:** In a 14-day review press Check, then "Show the solution" while Python loads.
- **Expected:** It stays "Not this time."
- **Actual:** It changes to "Correct. One miss brings the whole skill back soon". Stored: false, then true.
- **Cause:** The running check uses an old value.
- **Proposed fix:** Ignore results after the first answer.

#### QA-23: "Add spaces" is unclear, and our solution refuses "A 17"

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/projects.yaml, requirement 2 of Projects B and C
- **Steps:** Give the solution "A 17", "A - 17" and "A- 17".
- **Expected:** Accepted, or ruled out by the text.
- **Actual:** All three are refused. " a-17 " works.
- **Cause:** The text doesn't say where.
- **Proposed fix:** Write "spaces before or after it".

#### BA-R3-2: "Not passed yet" is shown to someone who has passed (also PO-R3-4)

**Severity:** minor. **Status:** open.

- **Where:** components/Evaluation.tsx
- **Steps:** Pass, start the other version and submit it blank.
- **Expected:** Still passed, with the latest attempt shown separately.
- **Actual:** "Not passed yet: 23%" beside a menu that says "Passed".
- **Cause:** Only the latest attempt is used.
- **Proposed fix:** Use passedEvaluation for the heading and label the latest attempt.

#### BA-R3-4: The simulator accepts text before a tool result

**Severity:** minor. **Status:** open.

- **Where:** content/support/sim_model.py _validate; content/lessons/01/3-round-trip.yaml
- **Steps:** Send a text block and then the tool_result.
- **Expected:** Rejected. Anthropic's documentation says this "causes a 400 error".
- **Actual:** Accepted, and the rule isn't in the lesson's table.
- **Cause:** Position isn't checked.
- **Proposed fix:** Reject it and add the rule to the table.

#### BA-R3-5: Reviews repeat questions after a miss, although new ones are promised (also PO-R3-2)

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/reviews.yaml; components/ReviewSession.tsx
- **Steps:** Replay one skill and miss the 7-day review.
- **Expected:** New questions.
- **Actual:** The next 3-day review repeats both questions of the first review.
- **Cause:** Six recall, three diagnosis and three design items for each skill.
- **Proposed fix:** Add items: at least two recall for each skill. Until then promise new questions only while some are left.

#### BA-R3-6: Answers entered before the page finishes loading are erased

**Severity:** minor. **Status:** open.

- **Where:** components/Steps.tsx
- **Steps:** Delay the scripts by 4 seconds and type in Section 2's explanation box.
- **Expected:** Kept, or not yet possible.
- **Actual:** The box is emptied without a message.
- **Cause:** The fields work before the page's code does.
- **Proposed fix:** Disable them until progress has loaded.

#### PO-R3-3: Marks on evaluation explanations are lost on reload (also QA-R3-7)

**Severity:** minor. **Status:** open.

- **Where:** components/Evaluation.tsx
- **Steps:** Tick all 7 points and reload.
- **Expected:** Kept.
- **Actual:** 0 of 7 are ticked. "See my result" would then score 0% without asking.
- **Cause:** Kept only in memory.
- **Proposed fix:** Store them with the evaluation. Ask before scoring a written explanation with no ticks.

#### PO-R3-5: The first tool definition in Section 2 isn't valid JSON

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/2-describe.yaml
- **Steps:** Parse the block marked as JSON.
- **Expected:** It parses.
- **Actual:** "Invalid control character at: line 3".
- **Cause:** The description runs over three lines.
- **Proposed fix:** Put it on one line.

#### AR-R3-3: A password reset doesn't lift the lock

**Severity:** minor. **Status:** open.

- **Where:** scripts/reset-password.ts
- **Steps:** Fail 11 sign-ins, reset the password and sign in with the new one.
- **Expected:** It works.
- **Actual:** 429 "Too many attempts".
- **Cause:** Failed attempts are kept.
- **Proposed fix:** Delete them for that name after a reset.

#### AR-R3-4: A list as system text replaces the lesson with an error page

**Severity:** minor. **Status:** open.

- **Where:** components/Conversation.tsx
- **Steps:** Run create(system=[{"type":"text","text":"Be brief."}], ...).
- **Expected:** Shown, or refused clearly.
- **Actual:** "This page couldn't load" (React error 31).
- **Cause:** It is drawn without being turned into text.
- **Proposed fix:** Convert it to text and put an error boundary around the output.

#### AR-R3-5: A NaN value is reported as an endless loop

**Severity:** minor. **Status:** open.

- **Where:** public/py-worker.mjs; content/support/harness.py
- **Steps:** Run code whose tool schema holds float("nan").
- **Expected:** Output, or an error about the value.
- **Actual:** "Stopped after 10 seconds. Look for a loop that never ends." The output is lost.
- **Cause:** The result isn't valid JSON, and the worker has no error handling.
- **Proposed fix:** Make the result safe and always send a reply.

#### AR-R3-6: The p-conversation solution stays broken after one outage

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/p-conversation/solution.py
- **Steps:** Ask during an outage, end it, then say "Hello!".
- **Expected:** It works again.
- **Actual:** BadRequest for every later question.
- **Cause:** The request is stored, and the failed lookup leaves no result.
- **Proposed fix:** Return an error result for an outage and test it.

#### AR-R3-7: Evaluation code turns a KeyError into a message for the model

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/eval-a-build and eval-b-build, starter.py and solution.py
- **Steps:** Call run_tool with an unknown tool name.
- **Expected:** "Unknown tool: ..."
- **Actual:** {"error": "'delete_everything'"}
- **Cause:** except LookupError also catches KeyError.
- **Proposed fix:** Look the handler up first. Keep KeyError from bugs out of the message.

#### AR-R3-8: No test notices a second request without the tools

**Severity:** minor. **Status:** open.

- **Where:** content/lessons/01/exercises/s3-build and project-a, b and c, tests.py
- **Steps:** Remove tools from the second request.
- **Expected:** A test fails. The task and Anthropic's documentation say to send the same tools.
- **Actual:** All tests pass in all four.
- **Cause:** Requests aren't compared.
- **Proposed fix:** Compare the tools, and in the projects the system text. Add mutants.

#### QA-R3-2: Today promises a partly written version that doesn't exist

**Severity:** minor. **Status:** open.

- **Where:** lib/adapt.ts forSkill
- **Steps:** Fail s1-break twice and open Today.
- **Expected:** Only real help is offered.
- **Actual:** "You can start from a partly written version." The task has none.
- **Cause:** The rule doesn't know which tasks have one.
- **Proposed fix:** Pass that fact to the rule, and point to hints otherwise. Add a test.

#### QA-R3-3: After a few misses a skill can never be Retained again

**Severity:** minor. **Status:** open.

- **Where:** lib/learning.ts review(); content/lessons/01/reviews.yaml
- **Steps:** Replay one missed 14-day and one missed 30-day review, then 200 passes.
- **Expected:** Retained is possible again, or the page explains why not.
- **Actual:** Demonstrated until 2042.
- **Cause:** Every item must be unseen, and the items run out.
- **Proposed fix:** Add coding and design items, or count an item as unseen after a long gap and write that rule in the plan. Add a test.

#### QA-R3-4: The page doesn't show how to leave the editor by keyboard

**Severity:** minor. **Status:** open.

- **Where:** components/CodeStep.tsx; components/Editor.tsx
- **Steps:** Press Tab five times in the editor.
- **Expected:** A visible hint (WCAG 2.1.2).
- **Actual:** Focus stays, and the hint is only in the aria-label.
- **Cause:** Written for screen readers only.
- **Proposed fix:** Show "Press Escape, then Tab, to leave the editor."

#### QA-R3-5: Printed output disappears on Check

**Severity:** minor. **Status:** open.

- **Where:** components/CodeStep.tsx
- **Steps:** Print a line in ask() and press Check.
- **Expected:** Shown with the failed test.
- **Actual:** Shown nowhere, although the harness collects it.
- **Cause:** Never connected.
- **Proposed fix:** Show stdout under a failed test.

#### QA-R3-6: Long output is cut without a note

**Severity:** minor. **Status:** open.

- **Where:** content/support/harness.py
- **Steps:** Print 5,000 lines.
- **Expected:** A note that it was cut.
- **Actual:** It stops at "line 2110".
- **Cause:** A plain slice.
- **Proposed fix:** Add a note when text is cut.

### Notes for fixing

- Step ids are permanent, and stored answers use option positions. Change the wording of options, not their order.
- Fix AR-2 and AR-3 together, and BA-2 with BA-3. PO-2, QA-7, QA-8 and BA-R3-4 all change the simulator, so run every exercise again afterwards.
- Every fix to an exercise's tests needs the right and wrong versions listed here as permanent checks.

## Findings rejected or changed

No finding was rejected completely. These parts were not accepted:

| Finding | Decision |
|---|---|
| BA-9, disputed | Accepted only as a contradiction in the plan. The claim that the evaluation passes people wrongly is rejected: the code follows the sentence below the table, and learners are told that rule |
| QA-1, QA-2 | Critical lowered to major. My attempts with these answers still passed. Version A scored 89%. Version B scored 81%, with a wrong cause and two wrong questions as well |
| QA-11 | Major lowered to minor. A learner has to add the unsafe line on purpose |
| BA-6 | Major lowered to minor. Only learners who took version B are affected, and most of the task is still new |
| QA-19, QA-20 | Major lowered to minor. The rules work today, and only the tests are missing |
| AR-1 | Major raised to critical, as in QA-15. Later work never reaches the database |
| BA-2, QA-21 | Major raised to critical. It teaches something false |
| BA-3 | Kept at major. The recommended practice is right, and only the reason is wrong |
| BA-R3-3 | Minor raised to major, as in PO-R3-1. Practice on what was missed is a promise of the plan |

## Coverage

The lead's reproductions are in the defects above. The evidence below comes from the reviewer named, unless it says "Lead". A FAIL points to defects.

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | FAIL | Read every question, table, rubric and hint. BA-1, BA-2, BA-3 |
| Requirements traced to evidence | Business analyst | FAIL | All planned parts exist. Project tests have gaps: QA-3, QA-9, QA-10 |
| Business logic | Business analyst | FAIL | Review gaps match the plan. BA-R3-1, BA-6, BA-8 |
| End-to-end | Business analyst | PASS | 82 of 82 browser checks on port 4101, and both evaluation versions completed |
| Requirement drift | Business analyst | FAIL | BA-9 |
| Mock data leakage | Business analyst | PASS | A search found only lesson text that says the model is simulated. Database rows were not inspected for this |
| Data simulation is admitted | Business analyst | FAIL | BA-3, BA-4, BA-5, BA-R3-4 |
| Incomplete implementation | Business analyst | PASS | Content check: 43 exercises, 0 problems. Lead: same result. It misses AR-R3-2 |
| Depth and practical value | Product owner | FAIL | Five full sections, 13 practice steps, 3 tickets and 3 projects. BA-1, PO-2, PO-4, PO-5 |
| Wording and clarity | Product owner | FAIL | PO-6, PO-8 |
| UI | Product owner | FAIL | 16 pages at 3 sizes. PO-7 |
| UX | Product owner | FAIL | PO-3, PO-R3-1 |
| Navigation | Product owner | PASS | Links and anchors reached the right places. Unknown pages give 404. AR-13 affects only the time before JavaScript loads |
| Responsive | Product owner | PASS | No sideways scrolling on 16 pages at 375, 820 and 1366 pixels, or on 4 pages at 320 |
| Accessibility | Product owner | FAIL | PO-9, PO-10, QA-R3-4. axe also reported an empty table header in Section 2 and a skipped heading level in the practice set. Not tested with a screen reader |
| Compatibility | Product owner; run by business analyst | PASS | Firefox 155: 82 of 82. WebKit 26.6, second run: 81 checks passed, and the console check failed on cancelled requests. Not tested: Safari itself and real phones |
| API | Architect | FAIL | AR-1, AR-9, AR-14 |
| Database | Architect | PASS | 13 of 13 storage tests on PostgreSQL 16. No orphan rows after deleting a user |
| Integration | Architect | FAIL | AR-1, AR-R3-1 |
| State management | Architect | FAIL | AR-5, AR-13 |
| Concurrency | Architect | FAIL | 40 parallel syncs were kept. AR-7 |
| Security | Architect | FAIL | Cookies, cross-site requests and access between learners are sound. AR-2, AR-8, AR-15 |
| Performance | Architect | PASS | Sync p95 16 ms. First Run 2.5 s |
| Load | Architect | PASS | 200 learners, 1,000 of 1,000 syncs succeeded. p95 1.4 s |
| Stress | Architect | FAIL | AR-3, AR-8 |
| Reliability | Architect | FAIL | AR-6, AR-11, AR-R3-5 |
| Recovery | Architect | FAIL | Killed 4 times, 0 of 19,220 saved events lost. Lead: changed from PASS because of AR-R3-1 |
| Deployment | Architect | PASS | A copy built with webpack, and Lead did the same. Not tested: a real host, or an https proxy |
| Data lifecycle | Architect | FAIL | AR-10 |
| Silent failures | Architect | FAIL | AR-1, AR-6, AR-R3-1 |
| Duplicate implementation | Architect | PASS | Read all of lib, app and components |
| Dead code | Architect | FAIL | AR-16 |
| Hardcoded values | Architect | PASS | The rules use named constants. One size limit is written in three files, with equal values |
| Architecture | Architect | FAIL | The event log and transactions are sound. AR-12, AR-R3-7 |
| Dependencies exist | Architect | PASS | npm ls and the type check are clean. npm audit found 0 vulnerabilities |
| Technical debt | Architect | PASS | 45 of 45 unit tests and no stray TODOs. Test gaps are QA-19 and QA-20 |
| Functional | QA | FAIL | 82 of 82 browser checks. PO-3 |
| Negative | QA | FAIL | AR-1, AR-5 |
| Boundary | QA | FAIL | Pass limits hold at 60% for a part. Exactly 80% overall was not tried. AR-10, QA-23 |
| Exploratory | QA | FAIL | BA-2, QA-22 |
| Regression | QA | PASS | Unit, content and browser checks pass on the unchanged code |
| Exercise tests accept right answers | QA | FAIL | BA-1, PO-2, QA-4, QA-7, QA-8, QA-12 |
| Exercise tests refuse wrong answers | QA | FAIL | QA-3, QA-5, QA-9, QA-10, QA-11, QA-13 |
| Fake functionality | QA | PASS | No placeholder features. Stored evaluation rows match the screen |
| False success messages | QA | FAIL | AR-10, QA-22 |
| Broken integrations | QA; run by product owner | PASS | The site passed the browser run on PostgreSQL 16 and recovered after an outage. Not tested: a remote server that needs TLS |
| Test bias | QA | FAIL | QA-14 |
| False test coverage | QA | FAIL | QA-20, QA-9, QA-10 |
| Mutation testing | QA | FAIL | 18 of 23 faults in lib/ were caught. Lead: 82 of 82 checks passed with the evaluation's rules broken (QA-19) |

## Requirement traceability

From the business analyst's evidence, with the open defects added.

| Requirement in docs/PLAN.md | Evidence | Result |
|---|---|---|
| Five sections, each with a build and a failure to fix | All five found, with the planned tasks | Met. Defects in some tasks: PO-2, QA-4, QA-5, QA-7, AR-R3-2 |
| 10 to 15 mixed practice items | 13 found | Met. BA-3 in one reason |
| Three debug tickets, with no hint about the failing part | Three found, and the starters show the reported symptoms | Partly met: PO-4 |
| Projects A, B and C with the same six kinds of case | All found | Partly met: QA-3, QA-9 and QA-10 leave cases untested |
| Project B states its requirements | Read against its tests | Partly met: PO-6, QA-23 |
| Evaluation: 60 minutes, two versions, weights 40/25/20/15 | Found, and both versions taken | Partly met: BA-1 marks right answers wrong |
| Pass at 80% overall, 60% in each part, and the access test | Works in the browser | Met. BA-9 in the plan, QA-19 in the tests |
| Anything missed creates targeted practice | Failed attempts taken | Not met: PO-3, PO-R3-1 |
| Reviews after 1, 3, 7, 14 and 30 days | Replay and unit tests | Met |
| Each review uses a new situation | Content read and schedule replayed | Partly met: BA-6, BA-7, BA-R3-5 |
| Status rules, from Learning to Retained | Single events and long schedules replayed | Partly met: BA-8, BA-R3-1, QA-R3-3 |
| Help when something goes wrong | 32 learning and adaptation tests pass | Partly met: AR-5, QA-R3-2, BA-R3-1 |
| Everything is saved (README) | Browser run and export | Not met: AR-1, AR-10, AR-R3-1 |
| The simulated model is admitted | Sections 1 and 4 say so | Partly met: BA-3, BA-4, BA-5, BA-R3-4 |
