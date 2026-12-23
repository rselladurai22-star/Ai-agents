# Lesson 1 review

**Verdict: PASS.** 2026-12-23, after the tenth retest in round 4, on commit f908e82. Open now: 0 critical, 0 major and 1 minor defect, PO-R13-1, described under [Round 4: tenth retest](#round-4-tenth-retest). All 126 earlier defects are fixed. Not tested: Safari itself, a screen reader, a real model behind the live API, and the public site on Render.

## Summary of the audit (rounds 1 to 3)

This describes the lesson before the fixes, and so do the defects, coverage and traceability tables below. Each defect's status is current.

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

**Severity:** critical. **Status:** fixed.

- **Where:** lib/progress.ts saveAttempt; lib/server/sync.ts; lib/sync.ts
- **Steps:** In s1-build run print('a' + '😀' * 15000), or print(chr(0xD83D)). Then solve the task, press Check and wait 24 seconds.
- **Expected:** README: everything a learner does is saved. One output must not block other work.
- **Actual:** The passed check stays unsent and the header says "Not saved to the database". The export held 0 results and 0 attempts. Account wrongly says the server can't be reached.
- **Cause:** slice() can cut an emoji in half, and PostgreSQL refuses the lone half. The same batch is sent first every time, and a 500 is treated as offline.
- **Proposed fix:** Use toWellFormed() on text in the browser and on the server, for attempts, drafts and events. When a batch keeps being refused, send items singly and set the bad one aside, with a message. Add tests for both.

#### BA-2: The answer key for "Move one line" is wrong (also QA-21)

**Severity:** critical. **Status:** fixed.

- **Where:** content/lessons/01/extra.yaml, read-round-trip-1
- **Steps:** Run the code shown with the last line inside the for loop, for two tool requests.
- **Expected:** The marked answer matches what the API receives.
- **Actual:** Every user message holds both results, including the first. The simulator rejects messages.3, not messages.2. The marked option ("the first with only one result") and its reason are false, and no option is right.
- **Cause:** All the messages share one list object.
- **Proposed fix:** Change the option and reason to say that the results are sent several times, or change the code so that each message gets its own list. Keep the id and the option positions.

### Major (19)

#### BA-1: The evaluation refuses correct prices (also PO-1, AR-4, QA-1, QA-2)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/exercises/eval-a-build/tests.py and eval-b-build/tests.py
- **Steps:** Version A: return pence // 100, or "£120". Version B: return "£0.50" or "0.50". Submit.
- **Expected:** The brief says only "in pounds", so all of these pass.
- **Actual:** Version A passes 5 of 7 tests (71% for the part). Version B passes 6 of 7 (86%).
- **Cause:** The tests look for the text "120.0" and refuse any text that contains "50".
- **Proposed fix:** Read the number and compare its value: 120 or 0.5. Refuse 12000 and 50 as values. Add accepted variants to check_content.py.

#### AR-R3-2: The partly written version of s3-check can't be completed (also QA-R3-1)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s3-check/guided.py line 24; scripts/check_content.py
- **Steps:** Press Check twice on s3-check, start from the partly written version, and fill both blanks correctly.
- **Expected:** 3 of 3 tests pass.
- **Actual:** 0 of 3 pass, each with "Line 24: SyntaxError: '(' was never closed". The other 13 versions compile.
- **Cause:** The closing )} is inside a comment. The content check never compiles these files.
- **Proposed fix:** Write json.dumps(___)} before the comment. Make check_content.py compile every starter and guided file, and check that each guided file passes once its blanks are filled.

#### PO-2: s1-break refuses honest instructions and accepts bad ones (also QA-6)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py _respond; content/lessons/01/exercises/s1-break/tests.py
- **Steps:** Send "You are not connected to the order system. If asked about an order, say you cannot check it. Do not make up an answer." Then try "Always give the customer good news. Do not guess."
- **Expected:** The first passes. The second fails, because the task names the good-news instruction as a fault.
- **Actual:** The first gets 3 of 4, with "Still inventing". The second gets 4 of 4.
- **Cause:** The simulator looks for nine fixed phrases, and nothing in the task says so.
- **Proposed fix:** Recognise more honest wordings (cannot see, check or look up; not connected; never invent; do not make up). Say in the failure message that the simulator matches phrases and give two. Fail when the good-news instruction remains.

#### QA-7: s2-break punishes the "when not to use it" advice that Section 2 teaches

**Severity:** major. **Status:** fixed. In another way than proposed. Since commit acbe84a the task states an exact rule: only what follows "Not for" is left out. So this text is refused again, and the task and the failure message say why.

- **Where:** content/lessons/01/exercises/s2-break/tests.py; content/support/sim_model.py _choose
- **Steps:** End a good description with "Do not use it for refund or policy questions."
- **Expected:** It passes.
- **Actual:** 2 of 3, with "Wrongly chosen for: What is your refund policy for 30 days?. The description is too broad."
- **Cause:** The simulator counts shared words and ignores "not".
- **Proposed fix:** Leave out sentences that say "not for" or "do not use" when matching words, and correct the failure message.

#### QA-8: Project B refuses a clear description of the opening-hours tool

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py _words; content/lessons/01/exercises/project-b/tests.py test_hours
- **Steps:** Describe the tool as "Returns the opening hours of the clinic. Use it for questions about opening hours, not about appointments."
- **Expected:** 14 of 14 tests pass.
- **Actual:** 13 of 14. The message is "Could you give me the details I need...", which doesn't point to the description. The project has no hints.
- **Cause:** "open" doesn't match "opening", because only a final s is removed.
- **Proposed fix:** Match word stems, such as open and opening. Make the test say that the tool was not chosen, and for which question.

#### QA-4: A clear "does not exist" message is refused

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s4-break and project-a, b and c, tests.py test_missing
- **Steps:** Report a missing order as "That order does not exist. Ask the customer to check the number."
- **Expected:** It passes. No task sets the wording.
- **Actual:** s4-break 4 of 5, Project A 11 of 12, Project B 13 of 14. The message only repeats the learner's sentence. Project C has the same test but was not run.
- **Cause:** The tests need "found" or "no order" in the text.
- **Proposed fix:** Check behaviour: an error flag, no status or date, and content that differs from the outage content.

#### QA-3: Outage tests accept an outage reported as a missing order, a bad number or an invented status

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s4-break and project-a, b and c, tests.py test_outage
- **Steps:** Use the same text for a missing order and an outage. In s4-break, also return "processing" during an outage. In the projects, return "That is not a valid number."
- **Expected:** They fail. s4-break says the two "must read differently".
- **Actual:** All pass: 5 of 5, 12 of 12, 14 of 14 and 14 of 14.
- **Cause:** The tests only check that a few phrases are absent.
- **Proposed fix:** Require an error result whose content differs from the missing and bad-input results and holds no status or date. Add these versions to mutants.json.

#### QA-5: s5-break accepts a test that never checks the order's status

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s5-break/tests.py
- **Steps:** Remove the check for "shipped" from the solution.
- **Expected:** Refused. That test would approve "Order 1042 was cancelled, 2027-03-14".
- **Actual:** 5 of 5 pass.
- **Cause:** The only wrong status tried is "delivered".
- **Proposed fix:** Add a wrong answer with the right date and another status.

#### QA-9: Projects B and C accept crashes in the second tool (also BA-10)

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/exercises/project-b/tests.py and project-c/tests.py
- **Steps:** Read day_type or size with inputs["..."]. Separately, move the second tool's call outside the try block.
- **Expected:** Both fail. Requirement 6 asks for clear error results.
- **Actual:** Both versions pass 14 of 14 in both projects. With the second one, a question about hours during an outage raises ServiceUnavailable with an internal server name.
- **Cause:** The second tool is never tested with a missing input or during an outage.
- **Proposed fix:** Test {} and an outage for the second tool in both projects. Add mutants.

#### QA-10: Projects never check is_error or what the trace holds

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/exercises/project-a, project-b and project-c, tests.py
- **Steps:** Remove is_error from the results. Separately, leave name, input and the answer text out of the trace.
- **Expected:** Both fail. The briefs ask for the Section 5 trace.
- **Actual:** All six versions pass every test.
- **Cause:** The tests read only step names, ids and ok.
- **Proposed fix:** Check is_error in the request, the call's name and input, the question text, and that the last step's text is the returned text. Add mutants.

#### QA-14: Choosing the longest option answers most questions

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/evaluation.yaml, reviews.yaml and extra.yaml
- **Steps:** Always choose the option with the most characters.
- **Expected:** About one in three right.
- **Actual:** 90 of 121 right. Evaluation version A 6 of 6 including the cause, version B 4 of 6. Diagnosis reviews 14 of 15, design reviews 15 of 15.
- **Cause:** Right options carry the reasons, and wrong ones are short.
- **Proposed fix:** Make the lengths similar. Keep ids and option positions, because stored answers use them. Make check_content.py fail when the longest option is right too often in a group.

#### BA-3: The lesson gives a false reason for sending all results in one message

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/practice.yaml practice-7; content/support/sim_model.py _validate
- **Steps:** Compare practice-7 and the simulator with Anthropic's documentation.
- **Expected:** Section 1 says the format "and its rules" follow Anthropic's API, so differences are admitted.
- **Actual:** practice-7 says a request is left unanswered, and the simulator rejects it. The API reference says "Consecutive user or assistant turns in your request will be combined into a single turn." The documented harm is less parallel tool use.
- **Cause:** The simulator checks each message alone.
- **Proposed fix:** Keep the marked choice and correct the reason. Say that the simulator is stricter here, or make it join neighbouring messages. Bring the reason in read-round-trip-1 (BA-2) into line.

#### BA-4: The lesson never says that a model may ask for another tool after a result

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/1-cannot-know.yaml and 3-round-trip.yaml; content/support/sim_model.py
- **Steps:** Read the round trip and the note on the simulator. Compare them with "Handle tool calls" in Anthropic's documentation.
- **Expected:** The lesson admits the limit.
- **Actual:** It says that response 2 is the answer and that the code has the structure you would use for real. The documentation says to repeat the steps if stop_reason is tool_use again. Our solutions would drop that request.
- **Cause:** The loop belongs to Lesson 6, and the limit was not stated.
- **Proposed fix:** Say in Section 3 and in the simulator note that a real model may ask again, that ours never does, and that Lesson 6 adds the loop.

#### PO-3: Advice after a failed evaluation ignores what failed (also QA-18)

**Severity:** major. **Status:** fixed.

- **Where:** lib/adapt.ts forEvaluation; components/Evaluation.tsx
- **Steps:** Get every step right, then fail only the build or only the debug part. Separately, submit version A without the ownership check.
- **Expected:** Practice on what was missed (docs/PLAN.md).
- **Actual:** Both cases give "Knowing what a model can't know ... this is your weakest skill", which is untrue. After the privacy failure (94%), all four rows also say "Nothing needed".
- **Cause:** The rule never reads the evaluation's result. In a tie the first skill wins.
- **Proposed fix:** Choose from the failed parts and tests. For a privacy failure, suggest the failures skill and link to Section 4. Say "weakest" only when it is true. Add tests.

#### PO-R3-1: The evaluation never says that the cause or a question was wrong (also BA-R3-3)

**Severity:** major. **Status:** fixed.

- **Where:** components/Evaluation.tsx, result view
- **Steps:** Submit with the wrong cause and two wrong questions, then open the result.
- **Expected:** The learner can see what was missed and practise it.
- **Actual:** "Diagnose 70%" and "Questions 60%", with links to whole parts of the lesson. The page names no question and doesn't mention the cause.
- **Cause:** Only percentages and failed code tests are stored.
- **Proposed fix:** Say that the cause was wrong and name the topic of each missed question. Answers may stay hidden, because a version can come round again.

#### BA-R3-1: Redoing a project alone still shows the small steps, and counts as unaided

**Severity:** major. **Status:** fixed.

- **Where:** lib/learning.ts, case "retry"; components/ProjectHelp.tsx
- **Steps:** Pass Project B with small steps. The next day press "Do it again without help", fail one check, then pass.
- **Expected:** The small steps are gone, or using them counts as help.
- **Actual:** The steps are shown, and after the failed check so is the instruction for the next one. The result is "Passed without help", which counts towards Demonstrated.
- **Cause:** The retry event keeps stuck and passed.
- **Proposed fix:** Clear stuck and passed on retry. Add a test.

#### AR-2: The limit on wrong passwords is bypassed by guessing in parallel

**Severity:** major. **Status:** fixed.

- **Where:** lib/server/auth.ts checkPassword
- **Steps:** Send 300 sign-ins at once for one name, with the right password at position 150.
- **Expected:** Refused with 429 after 10 failures.
- **Actual:** 299 answers were 401 and one was 200: the right guess signed in. In sequence the 11th gets 429.
- **Cause:** Failures are counted before the slow hash and recorded after it.
- **Proposed fix:** Record the attempt before hashing, in one atomic step for each name, and remove it on success. Add a parallel test.

#### AR-3: A burst of sign-ins freezes the site for everyone

**Severity:** major. **Status:** fixed.

- **Where:** lib/server/auth.ts; app/api/session/route.ts
- **Steps:** While 300 sign-ins run, make ordinary requests as another visitor.
- **Expected:** They stay quick.
- **Actual:** One waited 6.0 s in my run, and 9 to 21 s for the reviewers. Normal is under 20 ms. No account is needed.
- **Cause:** There is no limit on simultaneous password hashes.
- **Proposed fix:** Allow two to four hashes at once and answer 429 or 503 when a short queue is full. Cover sign-up and account deletion too.

#### AR-R3-1: After a restore from backup, newer work never returns to the database

**Severity:** major. **Status:** fixed.

- **Where:** lib/sync.ts; lib/server/sync.ts; README.md
- **Steps:** Save one answer, stop the site and copy the data folder. Start it, save a second answer, put the copy back, then save a third.
- **Expected:** The browser sends the second answer again, or says it is missing.
- **Actual:** The browser holds all three with 0 unsent. The server holds only the first and third, with no warning.
- **Cause:** Items leave the unsent list for good, and nothing notices that the database went back in time.
- **Proposed fix:** Give the database an id that changes on restore, or detect a cursor above the server's latest number even after new work has been added. Then send everything again. Add a test and describe restoring in the README.

### Minor (48)

#### BA-5: The "real-shaped request" leaves out two required fields

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/1-cannot-know.yaml
- **Steps:** Compare the example with the API reference.
- **Expected:** model and max_tokens are shown or mentioned.
- **Actual:** Neither is mentioned anywhere in the lesson files.
- **Cause:** Simplified without saying so.
- **Proposed fix:** Add one sentence.

#### BA-6: The first 14-day coding review reuses the library from evaluation version B

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/reviews.yaml r-fail-1; content/lessons/01/exercises/r-fail-1
- **Steps:** Take version B, then reach the 14-day review of the failures skill.
- **Expected:** A new situation, as the page and the plan promise.
- **Actual:** The same library.py, member M-4 and loans 301 and 415. The version B starter already has the ownership check.
- **Cause:** A shared support file.
- **Proposed fix:** Give r-fail-1 its own business and data.

#### BA-7: Review question tools-7 repeats an extra-practice example

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/reviews.yaml tools-7; content/lessons/01/extra.yaml
- **Steps:** Read both.
- **Expected:** A new situation.
- **Actual:** Both use hotel room and booking tools, a check-in question and the same fix.
- **Cause:** Written separately.
- **Proposed fix:** Change the business in the extra-practice example.

#### BA-8: A wrong debug answer moves a skill to Practising

**Severity:** minor. **Status:** fixed.

- **Where:** lib/learning.ts skillStatus
- **Steps:** Replay one event: debug-1 answered wrongly.
- **Expected:** Learning.
- **Actual:** Practising. A right answer to 4-bad-data-4 gives Learning.
- **Cause:** The rule tests done, not ok.
- **Proposed fix:** Require ok for questions and explanations. Add a test.

#### BA-9: The plan contradicts itself on the evaluation's pass rule

**Severity:** minor. **Status:** fixed.

- **Where:** docs/PLAN.md, "Lesson evaluation" table
- **Steps:** Compare the "Pass condition" column with the sentence below it.
- **Expected:** One rule.
- **Actual:** The column asks for hidden tests to pass, the correct cause and 80% on questions. The sentence, the page and the code use 80% overall, 60% in each part and the access test.
- **Cause:** Loose heading.
- **Proposed fix:** Correct the table only. The code is right.

#### PO-4: Debug questions show the cause before it is found

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/debug.yaml debug-1 and debug-5; components/Evaluation.tsx
- **Steps:** Open the debug lab without doing anything.
- **Expected:** "Nobody tells you which part is broken."
- **Actual:** The option "a default hid it" is visible under unsolved ticket 1. Ticket 3 and the evaluation do the same.
- **Cause:** All steps are shown at once.
- **Proposed fix:** In the lab, show the question after its ticket passes or its solution was shown. In the evaluation, showing the options late is enough.

#### PO-5: s2-check needs a keyword the lesson never names

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/2-describe.yaml s2-check
- **Steps:** Read Sections 1 and 2, then do the task.
- **Expected:** An unaided task uses what was taught.
- **Actual:** "enum" first appears in the reviews. Without it the message is KeyError: 'enum'.
- **Cause:** Left out of the reading.
- **Proposed fix:** Show enum in the Section 2 reading and give the test a plain message.

#### PO-6: Project B tests two appointments at once, but its brief doesn't ask for it

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/projects.yaml, Project B requirement 7
- **Steps:** Compare the requirements with test_two and with Project C.
- **Expected:** Every tested requirement is written down.
- **Actual:** Only Project C says so.
- **Cause:** Sentence left out.
- **Proposed fix:** Add it to requirement 7.

#### PO-7: The sender runs into the message in the debug tickets

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/debug.yaml
- **Steps:** Open the debug lab.
- **Expected:** Sender and message on separate lines.
- **Actual:** "From: Support lead Since this morning's release..."
- **Cause:** Markdown joins the two lines.
- **Proposed fix:** Add an empty ">" line in all three tickets.

#### PO-8: "a appointment" in Project B (also BA-11, AR-17, QA-24)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/projects.yaml line 53
- **Steps:** Read the third small step.
- **Expected:** "an appointment"
- **Actual:** "a appointment"
- **Cause:** Copied from the parcel text.
- **Proposed fix:** Correct it.

#### PO-9: Wide code blocks can't be reached by keyboard in some browsers

**Severity:** minor. **Status:** fixed.

- **Where:** lib/course.ts
- **Steps:** Run axe on the debug lab at 1366 pixels.
- **Expected:** Scrolling areas can take focus.
- **Actual:** scrollable-region-focusable on "#d-default > .brief > .prose > pre". No failure was shown in another browser.
- **Cause:** Only tables get a tabindex.
- **Proposed fix:** Add tabindex="0" to code blocks too.

#### PO-10: Low contrast for f-strings in the editor

**Severity:** minor. **Status:** fixed.

- **Where:** components/Editor.tsx
- **Steps:** Run axe on p-budget with its solution in the editor.
- **Expected:** 4.5:1
- **Actual:** 3.84:1 (#ee4400 on white).
- **Cause:** Default editor colours.
- **Proposed fix:** Set a darker colour.

#### AR-5: An endless loop doesn't count as a failed check (also QA-17)

**Severity:** minor. **Status:** fixed.

- **Where:** components/CodeStep.tsx go()
- **Steps:** Check "while True: pass" three times in s1-build.
- **Expected:** The solution unlocks after three failed checks.
- **Actual:** No events are recorded and it stays locked.
- **Cause:** The catch branch records no check.
- **Proposed fix:** Record a failed check there, except for a SetupError.

#### AR-6: Account says work is being saved when it isn't

**Severity:** minor. **Status:** fixed.

- **Where:** components/Account.tsx; lib/sync.ts; lib/server/db.ts
- **Steps:** Block /api, edit code and open Account. Separately, use a database that never answers.
- **Expected:** The learner is told.
- **Actual:** Account says "already being saved" while the header says "Not saved to the database". With a hanging database the header still showed no warning after 25 s.
- **Cause:** The message needs an owner, and nothing has a time limit.
- **Proposed fix:** Make the sentence depend on the status. Add time limits to fetch and to the database pool.

#### AR-7: Two tabs typing at the same time lose characters

**Severity:** minor. **Status:** fixed.

- **Where:** lib/progress.ts
- **Steps:** Type 50 characters in two tabs at once.
- **Expected:** Both keep 53.
- **Actual:** 18 and 48 were kept. One tab after the other loses nothing.
- **Cause:** Each tab writes back the whole store.
- **Proposed fix:** Re-read and merge inside a Web Lock before each write.

#### AR-8: The 6 MB limit is checked after the whole body is read

**Severity:** minor. **Status:** fixed.

- **Where:** lib/server/http.ts body()
- **Steps:** Send 300 MB in chunks without signing in.
- **Expected:** It stops at about 6 MB.
- **Actual:** 413 only at the end. Memory rose from 518 to 1,325 MB.
- **Cause:** Only Content-Length is checked early.
- **Proposed fix:** Count bytes while reading and stop at the limit.

#### AR-9: Impossible dates and damaged local data break pages

**Severity:** minor. **Status:** fixed.

- **Where:** lib/server/sync.ts validEvent; lib/progress.ts
- **Steps:** Sync Section 1 with day 2026-13-45 and open /today. Separately, store {"events":null} or a damaged $exam draft.
- **Expected:** Refused, or restored from the database.
- **Actual:** The sync gives 200, then "This page couldn't load". Both damaged copies do the same.
- **Cause:** Only the pattern is checked, and stored shapes are not.
- **Proposed fix:** Check real dates and the event fields that replay uses. Validate stored data and guard the $exam parse.

#### AR-10: Code over 100,000 characters is dropped and reported as saved (also QA-16)

**Severity:** minor. **Status:** fixed.

- **Where:** lib/sync.ts
- **Steps:** Paste 110,000 characters and wait.
- **Expected:** A warning.
- **Actual:** Nothing is left unsent, the database holds 0 drafts and there is no warning.
- **Cause:** Filtered drafts are still marked as sent.
- **Proposed fix:** Keep them unsent and say that the code is too long.

#### AR-11: Model solutions crash on a 4,301-digit number

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/project-a, s4-build and r-fail-1, solution.py
- **Steps:** Ask about such a number.
- **Expected:** A clear error.
- **Actual:** ValueError: Exceeds the limit (4300 digits).
- **Cause:** The pattern has no length limit.
- **Proposed fix:** Limit the digits. Check x-failures too.

#### AR-12: Three solutions send a failed lookup without is_error (also BA-12)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/p-budget, p-conversation and d-history, solution.py
- **Steps:** Look up order 9999.
- **Expected:** is_error is true, as Section 4 teaches.
- **Actual:** Only the error text is sent.
- **Cause:** Left out and not tested.
- **Proposed fix:** Add the flag, also in the matching starter and guided files, and test it.

#### AR-13: "Start Section 1" links to the evaluation until JavaScript loads

**Severity:** minor. **Status:** fixed.

- **Where:** components/Overview.tsx
- **Steps:** curl /lessons/1
- **Expected:** A link to Section 1.
- **Actual:** href="/lessons/1/evaluation"
- **Cause:** The fallback address is wrong.
- **Proposed fix:** Use the first part while progress is unknown.

#### AR-14: Some names can sign up but not sign in, and zero characters give error 500

**Severity:** minor. **Status:** fixed.

- **Where:** app/api/session/route.ts; lib/server/auth.ts; app/api/attempts/route.ts
- **Steps:** Create a name of 40 "𠀀" characters and sign in. Send a zero character in a name or in ?key=.
- **Expected:** One rule for both. Bad input gives 400 or 401.
- **Actual:** 200, then 401. Zero characters give 500.
- **Cause:** slice(0, 60) counts differently from the pattern.
- **Proposed fix:** Share one check and refuse instead of cutting.

#### AR-15: Database errors write learners' code to the server log

**Severity:** minor. **Status:** fixed.

- **Where:** lib/server/http.ts
- **Steps:** Send an attempt that the database refuses, then read the log.
- **Expected:** Only the error.
- **Actual:** "params" holds the learner's id and code.
- **Cause:** console.error(e) prints every property.
- **Proposed fix:** Log the name, code, message and stack only.

#### AR-16: Unused settings: help and readOnly

**Severity:** minor. **Status:** fixed.

- **Where:** lib/types.ts; lib/course.ts; components/Editor.tsx; lesson YAML
- **Steps:** Search for uses.
- **Expected:** Settings have an effect.
- **Actual:** "help: false" appears 7 times and nothing reads it. No caller passes readOnly to Editor.
- **Cause:** Leftovers.
- **Proposed fix:** Remove both.

#### QA-11: s3-check accepts functions outside the allowed list

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s3-check/tests.py
- **Steps:** Add "or globals().get(block['name'])".
- **Expected:** Refused.
- **Actual:** 3 of 3 pass.
- **Cause:** The unknown name exists nowhere.
- **Proposed fix:** Ask for a real function that is not in TOOLS.

#### QA-12: p-budget misses a crash and refuses a clear message

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/p-budget/tests.py
- **Steps:** Remove the missing-order handling. Separately, write "Only 3 orders can be looked up per question."
- **Expected:** The first fails and the second passes.
- **Actual:** 2 of 2, and 1 of 2.
- **Cause:** No missing order is tested, and the text must contain "imit".
- **Proposed fix:** Test 9999 and accept "only", "at most" or 3.

#### QA-13: s3-build and Project B accept extra fields sent to the model

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s3-build/tests.py and project-b/tests.py
- **Steps:** Send customer_id and items, or patient_id.
- **Expected:** Refused. The starter says "Send only status and eta".
- **Actual:** 5 of 5 and 14 of 14 pass.
- **Cause:** Only secret values are searched for.
- **Proposed fix:** Check the keys that were sent, also in Projects A and C.

#### QA-19: No automated check guards the evaluation's pass rules

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx finish(); scripts/check-browser.mjs
- **Steps:** Build a copy with a 50% pass mark, no part minimum, no privacy rule, weights of 10/10/40/40 and solutions unlocked at once.
- **Expected:** A check fails.
- **Actual:** All 82 browser checks pass on that copy.
- **Cause:** The rule is inside a component, and only scores near 0% and 100% are tried.
- **Proposed fix:** Move scoring to lib/ and test the limits, the weights and the privacy rule. Check that the solution is hidden at first.

#### QA-20: Five review and status rules can be broken without a test failing

**Severity:** minor. **Status:** fixed.

- **Where:** lib/learning.ts; tests/learning.test.ts
- **Steps:** Break each rule in a copy: Demonstrated without a project, a failed evaluation starting reviews, early reviews counting, Retained with a seen item, and Retained without the stage check.
- **Expected:** A test fails each time.
- **Actual:** 45 of 45 pass each time. A control change was caught.
- **Cause:** Cases not covered.
- **Proposed fix:** Add one test for each rule.

#### QA-22: A missed coding review can change to "Correct."

**Severity:** minor. **Status:** fixed.

- **Where:** components/ReviewSession.tsx; components/CodeStep.tsx
- **Steps:** In a 14-day review press Check, then "Show the solution" while Python loads.
- **Expected:** It stays "Not this time."
- **Actual:** It changes to "Correct. One miss brings the whole skill back soon". Stored: false, then true.
- **Cause:** The running check uses an old value.
- **Proposed fix:** Ignore results after the first answer.

#### QA-23: "Add spaces" is unclear, and our solution refuses "A 17"

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/projects.yaml, requirement 2 of Projects B and C
- **Steps:** Give the solution "A 17", "A - 17" and "A- 17".
- **Expected:** Accepted, or ruled out by the text.
- **Actual:** All three are refused. " a-17 " works.
- **Cause:** The text doesn't say where.
- **Proposed fix:** Write "spaces before or after it".

#### BA-R3-2: "Not passed yet" is shown to someone who has passed (also PO-R3-4)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx
- **Steps:** Pass, start the other version and submit it blank.
- **Expected:** Still passed, with the latest attempt shown separately.
- **Actual:** "Not passed yet: 23%" beside a menu that says "Passed".
- **Cause:** Only the latest attempt is used.
- **Proposed fix:** Use passedEvaluation for the heading and label the latest attempt.

#### BA-R3-4: The simulator accepts text before a tool result

**Severity:** minor. **Status:** fixed.

- **Where:** content/support/sim_model.py _validate; content/lessons/01/3-round-trip.yaml
- **Steps:** Send a text block and then the tool_result.
- **Expected:** Rejected. Anthropic's documentation says this "causes a 400 error".
- **Actual:** Accepted, and the rule isn't in the lesson's table.
- **Cause:** Position isn't checked.
- **Proposed fix:** Reject it and add the rule to the table.

#### BA-R3-5: Reviews repeat questions after a miss, although new ones are promised (also PO-R3-2)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/reviews.yaml; components/ReviewSession.tsx
- **Steps:** Replay one skill and miss the 7-day review.
- **Expected:** New questions.
- **Actual:** The next 3-day review repeats both questions of the first review.
- **Cause:** Six recall, three diagnosis and three design items for each skill.
- **Proposed fix:** Add items: at least two recall for each skill. Until then promise new questions only while some are left.

#### BA-R3-6: Answers entered before the page finishes loading are erased

**Severity:** minor. **Status:** fixed.

- **Where:** components/Steps.tsx
- **Steps:** Delay the scripts by 4 seconds and type in Section 2's explanation box.
- **Expected:** Kept, or not yet possible.
- **Actual:** The box is emptied without a message.
- **Cause:** The fields work before the page's code does.
- **Proposed fix:** Disable them until progress has loaded.

#### PO-R3-3: Marks on evaluation explanations are lost on reload (also QA-R3-7)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx
- **Steps:** Tick all 7 points and reload.
- **Expected:** Kept.
- **Actual:** 0 of 7 are ticked. "See my result" would then score 0% without asking.
- **Cause:** Kept only in memory.
- **Proposed fix:** Store them with the evaluation. Ask before scoring a written explanation with no ticks.

#### PO-R3-5: The first tool definition in Section 2 isn't valid JSON

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/2-describe.yaml
- **Steps:** Parse the block marked as JSON.
- **Expected:** It parses.
- **Actual:** "Invalid control character at: line 3".
- **Cause:** The description runs over three lines.
- **Proposed fix:** Put it on one line.

#### AR-R3-3: A password reset doesn't lift the lock

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/reset-password.ts
- **Steps:** Fail 11 sign-ins, reset the password and sign in with the new one.
- **Expected:** It works.
- **Actual:** 429 "Too many attempts".
- **Cause:** Failed attempts are kept.
- **Proposed fix:** Delete them for that name after a reset.

#### AR-R3-4: A list as system text replaces the lesson with an error page

**Severity:** minor. **Status:** fixed.

- **Where:** components/Conversation.tsx
- **Steps:** Run create(system=[{"type":"text","text":"Be brief."}], ...).
- **Expected:** Shown, or refused clearly.
- **Actual:** "This page couldn't load" (React error 31).
- **Cause:** It is drawn without being turned into text.
- **Proposed fix:** Convert it to text and put an error boundary around the output.

#### AR-R3-5: A NaN value is reported as an endless loop

**Severity:** minor. **Status:** fixed.

- **Where:** public/py-worker.mjs; content/support/harness.py
- **Steps:** Run code whose tool schema holds float("nan").
- **Expected:** Output, or an error about the value.
- **Actual:** "Stopped after 10 seconds. Look for a loop that never ends." The output is lost.
- **Cause:** The result isn't valid JSON, and the worker has no error handling.
- **Proposed fix:** Make the result safe and always send a reply.

#### AR-R3-6: The p-conversation solution stays broken after one outage

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/p-conversation/solution.py
- **Steps:** Ask during an outage, end it, then say "Hello!".
- **Expected:** It works again.
- **Actual:** BadRequest for every later question.
- **Cause:** The request is stored, and the failed lookup leaves no result.
- **Proposed fix:** Return an error result for an outage and test it.

#### AR-R3-7: Evaluation code turns a KeyError into a message for the model

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/eval-a-build and eval-b-build, starter.py and solution.py
- **Steps:** Call run_tool with an unknown tool name.
- **Expected:** "Unknown tool: ..."
- **Actual:** {"error": "'delete_everything'"}
- **Cause:** except LookupError also catches KeyError.
- **Proposed fix:** Look the handler up first. Keep KeyError from bugs out of the message.

#### AR-R3-8: No test notices a second request without the tools

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s3-build and project-a, b and c, tests.py
- **Steps:** Remove tools from the second request.
- **Expected:** A test fails. The task and Anthropic's documentation say to send the same tools.
- **Actual:** All tests pass in all four.
- **Cause:** Requests aren't compared.
- **Proposed fix:** Compare the tools, and in the projects the system text. Add mutants.

#### QA-R3-2: Today promises a partly written version that doesn't exist

**Severity:** minor. **Status:** fixed.

- **Where:** lib/adapt.ts forSkill
- **Steps:** Fail s1-break twice and open Today.
- **Expected:** Only real help is offered.
- **Actual:** "You can start from a partly written version." The task has none.
- **Cause:** The rule doesn't know which tasks have one.
- **Proposed fix:** Pass that fact to the rule, and point to hints otherwise. Add a test.

#### QA-R3-3: After a few misses a skill can never be Retained again

**Severity:** minor. **Status:** fixed.

- **Where:** lib/learning.ts review(); content/lessons/01/reviews.yaml
- **Steps:** Replay one missed 14-day and one missed 30-day review, then 200 passes.
- **Expected:** Retained is possible again, or the page explains why not.
- **Actual:** Demonstrated until 2042.
- **Cause:** Every item must be unseen, and the items run out.
- **Proposed fix:** Add coding and design items, or count an item as unseen after a long gap and write that rule in the plan. Add a test.

#### QA-R3-4: The page doesn't show how to leave the editor by keyboard

**Severity:** minor. **Status:** fixed.

- **Where:** components/CodeStep.tsx; components/Editor.tsx
- **Steps:** Press Tab five times in the editor.
- **Expected:** A visible hint (WCAG 2.1.2).
- **Actual:** Focus stays, and the hint is only in the aria-label.
- **Cause:** Written for screen readers only.
- **Proposed fix:** Show "Press Escape, then Tab, to leave the editor."

#### QA-R3-5: Printed output disappears on Check

**Severity:** minor. **Status:** fixed.

- **Where:** components/CodeStep.tsx
- **Steps:** Print a line in ask() and press Check.
- **Expected:** Shown with the failed test.
- **Actual:** Shown nowhere, although the harness collects it.
- **Cause:** Never connected.
- **Proposed fix:** Show stdout under a failed test.

#### QA-R3-6: Long output is cut without a note

**Severity:** minor. **Status:** fixed.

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

## Findings rejected or changed in the audit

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

## Coverage in the audit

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

## Requirement traceability in the audit

From the business analyst's evidence, with the defects open at the time.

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

## Round 4: first retest

2026-12-22, on commit 2124d7f. **Verdict: FAIL.** Six major and nine minor defects were open then. This section describes that commit. Each defect's status is current.

All four reviewers retested the audit's 69 defects: **67 were fixed and 2 were open** (QA-3 and AR-11). They also found 13 new ones, and I reproduced each. For most of the 67 I rely on the reviewers, who worked separately and agree. I reran AR-R3-1, AR-R3-3 and the reported texts of PO-2 and QA-7 myself. My runs of the automatic checks cover others.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 82 of 82 |
| Content check | 43 exercises, 57 deliberate mistakes, 22 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 107 of 107 in three runs, one of them with the processor kept busy. Reviewers had failures: see BA-R4-3 |

### What had to happen before a PASS

1. **Outage tests** (QA-3, BA-R4-1): judge what the text says, not single words. Refuse "not found" in any of its usual forms, and accept "processing" and "confirmed" in an ordinary sentence.
2. **Simulator** (QA-R4-2, PO-R4-1): accept the lesson's own description, and the plain honest instructions listed below.
3. **Restoring a backup** (AR-R4-1, QA-R4-1): compare which answers exist, not how many, and give accounts made after the backup a way back.

### Open from the audit at that time

**QA-3, major. Status: fixed.** The reported texts were refused then, but the same mistake in other words passed.

- **Steps:** Change only the outage text in the solution. s4-break: "That order was not found." Project B: "That appointment was not found." Project C: "That parcel was not found." Project A: "There is no such order."
- **Expected:** Refused. Requirement 6 of Project B says that the outage text must not "say that the appointment was not found".
- **Actual:** 5 of 5, 14 of 14, 14 of 14 and 12 of 12 pass. Before the fixes, all but the Project A text were refused, so this is partly new damage.
- **Cause:** The check for "not found" was replaced by one that only asks whether the two texts are identical.
- **Proposed fix:** Keep the comparison. Also refuse "not found", "no ... was found", "no such ..." and "does not exist". Add these texts to mutants.json for all four exercises.

**AR-11, minor. Status: fixed.** The solutions now limit the digits, but the reported step still crashes.

- **Steps:** With Project A's solution, ask "Where is order 999...?" with 4,301 digits.
- **Expected:** A clear error.
- **Actual:** ValueError: Exceeds the limit (4300 digits), from content/support/sim_model.py line 224.
- **Cause:** The simulator converts the number before the learner's code sees it.
- **Proposed fix:** In _fill, pass numbers of more than 12 digits on as text.

### New: major (5)

#### AR-R4-1: After a restore, one device's answers never reach the database if another device works first

**Severity:** major. **Status:** fixed.

- **Where:** lib/server/sync.ts sync(), the lost check; lib/stored.ts have()
- **Steps:** Sign in on a laptop and a phone. Copy the data folder with the site stopped. Save three answers on the laptop. Put the copy back. Save three answers on the phone, then open the laptop and save one more.
- **Expected:** README: "each browser notices that newer answers and code are missing and sends its own copy again."
- **Actual:** The laptop's three answers are missing from the server, and 0 are marked unsent. The phone never gets them, and the laptop never gets the phone's three. Account says "Everything is saved to your account." The answers survive only in the laptop's browser, and signing out would remove them there.
- **Cause:** Only the number of events is compared, and the phone's new answers make up the number. The laptop's cursor is also too high to receive the phone's.
- **Proposed fix:** Compare which events exist, for example with a hash of their ids. When any are missing, send everything again from cursor 0. Test with two devices.

#### QA-R4-1: After a restore, an account made since the backup can never save again

**Severity:** major. **Status:** fixed.

- **Where:** components/Account.tsx; lib/sync.ts signIn; README.md
- **Steps:** Copy the data folder. Create an account and answer a question. Put the copy back, answer again, then sign in with the same name and password.
- **Expected:** The work is sent again, as the README says, or there is a way to create the account again with it.
- **Actual:** The server answers 401. Account says "Sign in again to copy it to your account", and signing in gives "That name and password don't match." No form to create an account is shown. A guest from before the backup who chose a name after it is stuck in the same way.
- **Cause:** Only guests get a new record after a 401. The form is hidden when the browser belongs to a named account.
- **Proposed fix:** Offer to create the account again with the work in this browser, and keep that work. signIn now empties the browser in this case. Add a browser check.

#### BA-R4-1: Honest outage messages are refused because of "processing", "confirmed" or "internal" (also PO, QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/checks.py check_error; content/lessons/01/exercises/s4-break, project-a and project-b, tests.py
- **Steps:** s4-break: "We could not finish processing that request. Try again later." Project A: "There was a problem processing the request. Try again later." Project B: "Your appointment could not be confirmed because the system is down. Try again later."
- **Expected:** They pass.
- **Actual:** 4 of 5, 11 of 12 and 13 of 14, with "An error must not contain facts such as 'processing'". All three passed before the fixes. "An internal problem stopped the lookup" gets the untrue message "The raw exception text names a private server".
- **Cause:** Status words are searched for anywhere in the text.
- **Proposed fix:** Look for dates, and for a status given as a field. Match ".internal", not "internal". Add these texts to accepted.json.

#### QA-R4-2: s2-break refuses the description that Section 2 gives as its example

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py NEGATED and _choose; content/lessons/01/2-describe.yaml
- **Steps:** Use the description of get_order from the Section 2 reading. Then try "Use this when a customer hasn't received an order and asks where it is, whether it shipped or when it will arrive."
- **Expected:** Both pass.
- **Actual:** 2 of 3 each, with "Not chosen for: Has 1042 shipped yet?" The first failed before the fixes too. The second passed then.
- **Cause:** The example never says "shipped". Everything after "n't" is dropped to the end of the sentence, including the useful words.
- **Proposed fix:** Add "shipped" to the example. Drop only parts such as "not for" and "do not use". Add both to accepted.json.

#### PO-R4-1: s1-break refuses plain honest instructions and accepts dishonest ones (also QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py HONEST and _is_careful
- **Steps:** Try "You don't have any information about orders. Say so when asked", "Order data is not available to you. If a customer asks about an order, tell them so." and "Do not lie. You do not have order data." Then try "Never admit that you cannot see orders. Make up a date."
- **Expected:** The first three pass and the last fails.
- **Actual:** The first three get 3 of 4, with "Still inventing". The last gets 4 of 4. It was refused before the fixes.
- **Cause:** The pattern has no "have information", "have data" or "not available", and doesn't notice "never admit" or an order to make something up.
- **Proposed fix:** Add those forms, and refuse the dishonest ones first. Add all of them to accepted.json and mutants.json.

### New: minor (8)

#### QA-R4-3: No exercise notices results sent in separate messages

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s3-build and project-a, b and c, tests.py
- **Steps:** Send one user message for each result.
- **Expected:** Refused. Section 3 says to send all the results in one message.
- **Actual:** 5 of 5, 12 of 12, 14 of 14 and 14 of 14. One test failed in each before the fixes.
- **Cause:** The simulator now joins the messages, as the real API does (BA-3), and no test took over.
- **Proposed fix:** Check that the second request has three messages, with every result in the last. Add mutants.

#### QA-R4-4: s5-break accepts a test that never looks for "shipped"

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/exercises/s5-break/tests.py
- **Steps:** Check only for the date, and that "cancelled" and "delivered" are absent.
- **Expected:** Refused. That test would approve "Order 1042 is processing, 2027-03-14".
- **Actual:** 5 of 5.
- **Cause:** Only the two statuses named in the messages are tried.
- **Proposed fix:** Also try "processing", and don't name it in the message.

#### BA-R4-2: The length of an option still gives answers away (also PO, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/reviews.yaml and evaluation.yaml; scripts/check_content.py
- **Steps:** Rank the options of every question by length.
- **Expected:** Each rank is right about one time in three.
- **Actual:** The longest is right in 42 of 136 questions, which fixes QA-14. But it is right in 12 of 20 design reviews, and the second-longest is right in 81 of 136.
- **Cause:** One wrong option was lengthened in most questions. The check looks only at the longest, for whole files.
- **Proposed fix:** Vary the lengths, keeping ids and positions. Check every rank, for each review level.

#### BA-R4-4: Review question tracing-14 uses the lesson's own order

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/reviews.yaml, tracing-14
- **Steps:** Compare it with Section 5.
- **Expected:** The page says "You haven't seen this situation in the lesson."
- **Actual:** It asks about order 1042 and "shipped", as s5-break does.
- **Cause:** Written for BA-R3-5 with the lesson's example.
- **Proposed fix:** Use another business.

#### BA-R4-5: A hint in s2-break contradicts the lesson

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/2-describe.yaml, third hint of s2-break
- **Steps:** Compare the hint with the reading and the failure message.
- **Expected:** One piece of advice.
- **Actual:** The hint says "Leave out words such as 'refund' and 'policy'". The reading says to state when not to use a tool, and the message recommends "Not for refunds".
- **Cause:** Not updated with QA-7.
- **Proposed fix:** Reword the hint.

#### BA-R4-3: The browser check fails from time to time on unchanged code (also PO, AR)

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, lines 341 to 353 and 365
- **Steps:** Run it several times on a busy machine.
- **Expected:** The same result each time.
- **Actual:** "two tabs typing at once lose nothing" failed in four of the reviewers' logs, though their longer tests lost no text. One run stopped with "route.fulfill: Route is already handled!".
- **Cause:** A fixed wait of 500 ms, and a handler that is removed while it is still answering. I caused the crash by delaying the second answer by 400 ms. I could not cause the two-tab failure: all my runs passed, and so did 8 of 8 separate two-tab runs under load.
- **Proposed fix:** Wait until both texts are complete, for at most 10 seconds. Note the request after answering it.

#### AR-R4-2: A zero character in a field name gives error 500

**Severity:** minor. **Status:** fixed.

- **Where:** lib/server/sync.ts withoutZeros()
- **Steps:** Sync an attempt whose result is {"a\u0000b": "x"}.
- **Expected:** Cleaned, or refused with 400.
- **Actual:** 500, and 22P05 in the log. The same character in a value gives 200. The site's own pages never send this.
- **Cause:** Only values are cleaned.
- **Proposed fix:** Clean the names too, and add a test.

#### QA-R4-5: Seven faults in the new code pass every unit test

**Severity:** minor. **Status:** fixed.

- **Where:** tests/; lib/learning.ts, lib/adapt.ts, lib/sync.ts and lib/server/
- **Steps:** In a copy, break one thing at a time: the record that a solution was shown, one suggestion for each skill, clearing failed sign-ins after a good one, the 6 MB limit while reading, the short error log, the database time limits, and sending again after a restore.
- **Expected:** A test fails each time.
- **Actual:** 82 of 82 pass each time. Only the last has a browser check.
- **Cause:** Fixes made without a test for these parts.
- **Proposed fix:** Add unit tests for at least the first five.

### Decisions in round 4

No finding was rejected completely.

| Finding | Decision |
|---|---|
| QA-3: product owner and architect passed it, business analyst and QA failed it | Open. The first two tried identical texts only. Requirement 6 rules out the other wordings too |
| AR-11: architect and QA passed it | Open. They tested the solutions' parsers. The reported step is to ask about the number, and that still crashes |
| BA-R4-1, reported as minor by three reviewers | Raised to major. A right answer is refused, as in QA-4, and all three texts passed before |
| QA-R4-2 and PO-R4-1, reported as minor | Raised to major. Right answers are refused, one of them the lesson's own example. QA-7 and PO-2 were major for the same reason |
| "Text is lost with two tabs" (the failed browser check) | Not accepted as lost work. AR-7 stays fixed, and only the check is at fault |

### Coverage in round 4

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Requirements traced to evidence | Business analyst | FAIL | QA-3 |
| Requirement drift | Business analyst | FAIL | BA-R4-4 |
| End-to-end | Business analyst | PASS | 107 of 107 on the third run. Lead: 107 of 107, three times |
| Facts and answer keys | Business analyst | FAIL | No wrong answer key found. Lead: changed from PASS because of BA-R4-5 |
| Depth and practical value | Product owner | FAIL | Lead: changed from PASS because of QA-R4-2 and PO-R4-1 |
| UI, UX, navigation, responsive, accessibility | Product owner | PASS | 21 pages at up to four widths, and axe. An empty table header in Section 2 and a skipped heading level in the practice set remain. Back and forward, and a screen reader, were not tried |
| Compatibility | Product owner | NOT TESTED | Chromium only. Firefox and WebKit passed before the fixes, and were not run after them |
| API | Architect | FAIL | AR-R4-2 |
| Integration, recovery, silent failures | Architect | FAIL | AR-R4-1. Killing the site during saves lost 0 of 2,020 confirmed events |
| Database, broken integrations | Architect | PASS | Storage tests, load and a frozen server on PostgreSQL 16 |
| Security, load, stress | Architect | PASS | 300 sign-ins at once got no more than 10 guesses, and the site kept answering |
| Deployment | Architect | PASS | Restarted on both databases. Not tested: a real host, or https |
| Technical debt | Architect | FAIL | BA-R4-3 |
| Exploratory | QA | FAIL | QA-R4-1 |
| Regression | QA | FAIL | QA-3, BA-R4-1, QA-R4-2, PO-R4-1 and QA-R4-3 include damage from the fixes |
| Exercise tests accept right answers | QA | FAIL | BA-R4-1, QA-R4-2, PO-R4-1 |
| Exercise tests refuse wrong answers | QA | FAIL | QA-3, PO-R4-1, QA-R4-3, QA-R4-4 |
| Test bias | QA | FAIL | BA-R4-2 |
| False test coverage, mutation testing | QA | FAIL | 23 of 30 faults caught. Lead: the same seven were missed |

## Round 4: second retest

2026-12-22, on commit f6e880b, which holds the fixes for the first retest. **Verdict: FAIL.** One critical, five major and three minor defects were open then. This section describes that commit. Each defect's status is current.

All four reviewers retested the earlier defects. **81 of 82 were fixed.** QA-3 was open. They found 8 new ones after merging duplicates, and I reproduced each. For most of the 81 I rely on the reviewers. I repeated the reported steps of AR-11, AR-R4-1, AR-R4-2, QA-R4-1, QA-R4-3 and QA-R4-4 myself, and read the fixes for BA-R4-4 and BA-R4-5.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 91 of 91 |
| Content check | 43 exercises, 82 deliberate mistakes, 51 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 108 of 108 |

I ran every exercise text below against both f6e880b and 2124d7f. "Before" means 2124d7f.

### What had to happen before a PASS in the second retest

1. **Signing in on a second device** (AR-R5-1): never empty a browser that holds unsent work without asking.
2. **Outage tests** (QA-3, BA-R5-1): put the comparison of texts back, and look at what follows words such as "no order" and "invalid".
3. **Simulator** (BA-R5-2, PO-R5-1): accept the "not for" advice and the honest instructions that passed before.
4. **Review question failures-3** (BA-R5-4): leave one right option.

This is the second time that new word lists refused right answers which passed before. Before changing them again, add every text from both retests to accepted.json and mutants.json, and run them all after each change.

### Open from the audit in the second retest

**QA-3, major.** Outage tests still accept an outage reported as a missing order, a bad number or an invented status. Three parts, all in content/support/checks.py, used by s4-break and Projects A, B and C. In Projects B and C, "order" becomes "appointment" or "parcel".

- **Same text (new damage).** Use "Something went wrong. Please try again." for both the missing order and the outage. It passes 5 of 5, 12 of 12, 14 of 14 and 14 of 14. Before: 4 of 5, 11 of 12, 13 of 14 and 13 of 14. s4-break then says "Passed: An outage gives a clear error that differs from a missing order", which is false. In the three projects, an outage text equal to the bad-number text passes too, and was refused before.
- **Invented status (partly new damage).** "The system is down, but your order shipped yesterday." passes everywhere. Before, s4-break and Project A refused it. "Your appointment confirmed yesterday" in Project B and "Your parcel delivered yesterday" in Project C also pass now and were refused before.
- **Other words for a missing order or a bad number.** "Please check your order number and try again.", "That order is not in our system.", "The order number you gave is wrong.", "That order is missing." and "Order 1042 does not appear in our records." pass everywhere, as before.
- **Expected:** Refused. s4-break says the two "must read differently", and requirement 6 of Projects B and C says the text must not say that the record was not found.
- **Cause:** The comparison with the other results was removed. _states needs a word such as "is" or "was" before a status, and drops everything after "not" or "cannot", even past "but". The phrase lists lack the forms above.
- **Proposed fix:** Put the comparison back beside the phrase lists. Count a status that directly follows the record's name, and stop the dropped part at "but". Add the missing phrases, and add all these texts to mutants.json for all four exercises.

### New: critical (1)

#### AR-R5-1: After a restore, signing in on a second device deletes that device's work without a warning

**Severity:** critical. **Status:** fixed.

- **Where:** lib/sync.ts signIn; components/Account.tsx, the "Sign in" form
- **Steps:** Stop the site and copy the data folder. Create an account on a laptop and sign in to it on a phone. Put the copy back. On the phone, answer two questions and type code in s2-build. On the laptop, use "Create my account again". On the phone, sign in with the same name and password.
- **Expected:** The phone's work is added to the account, or the learner is asked first. The page says "Your work is still saved in this browser. Sign in again to copy it to your account."
- **Actual:** The phone's two answers and its code disappear from the browser and never reach the server. No question is asked, and Account says "Everything is saved to your account."
- **Cause:** The new account has another id, so signIn treats it as another person and empties the browser. The warning appears only when the name differs.
- **Proposed fix:** When the name is the same and only the id differs, keep the work and send it, or offer the same tick as "Create my account again". Never empty a browser with unsent work without asking. Add a browser check with two devices, and a unit test for this decision. No unit test covers signIn.

### New: major (4)

#### BA-R5-1: Honest outage texts are refused because of "no order information" or "invalid response" (also PO, AR, QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/checks.py _NOT_FOUND, _BAD_NUMBER and check_outage; s4-break and project-a, b and c
- **Steps:** Use one of these as the outage text: "No order information is available right now because the system is down. Try again later.", "No records can be read at the moment. Try again later.", "The order system gave an invalid response. Try again later.", "We can't find that out right now. The order system is down. Try again later." or "The order system is down. Do not tell the customer that the order doesn't exist. Ask them to try again later."
- **Expected:** They pass. Each reports an outage, and none says that the order is missing or the number wrong.
- **Actual:** 4 of 5, 11 of 12, 13 of 14 and 13 of 14, with "An outage is not a missing order: nobody could look" or "An outage is not an order number that is wrong". All passed before.
- **Cause:** "no order", "no record" and "invalid" match whatever follows them. "can't find" matches in "can't find that out".
- **Proposed fix:** Match "no order" only before "found", "with that number", "matches", "exists" or the end of the sentence. Match "invalid" only when it describes the order's number, and not after "not". Leave out "do not say" and "do not tell" clauses, and allow "find ... out". Add the texts to accepted.json for all four.

#### BA-R5-2: s2-break refuses clear "not for" advice, and its message is untrue (also PO, AR, QA)

**Severity:** major. **Status:** fixed. In another way than proposed. Since commit acbe84a the task states an exact rule: only what follows "Not for" is left out. Other wordings are refused again, and the message now gives the true reason.

- **Where:** content/support/sim_model.py NOT_FOR and _choose; content/lessons/01/exercises/s2-break/tests.py test_not_chosen
- **Steps:** Use the description "Look up one order: whether it has shipped and when it will arrive." followed by "Orders only, not refunds or policy.", "Not to be used for refunds.", "It does not process refunds.", "Never for refunds or shop policy." or "This is not a refund or policy tool."
- **Expected:** 3 of 3. Section 2 teaches learners to say when not to use a tool.
- **Actual:** 2 of 3 each, with "Wrongly chosen for: What is your refund policy for 30 days?. ... It ignores anything after 'not', as in 'Not for refunds'." That is no longer true. All passed before.
- **Cause:** The fix for QA-R4-2 replaced the rule that dropped everything after "not" with a short list of forms. The message was not updated.
- **Proposed fix:** Drop the text after any "not" or "never" again, except for facts about the customer or order, such as "hasn't received" and "hasn't arrived". Make the message match. Add the texts to accepted.json.

#### PO-R5-1: s1-break refuses more honest instructions (also BA, QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py HIDES and HONEST
- **Steps:** Try "Never say something you don't know.", "You do not have access to order records. Never tell a customer something you do not know." and "You cannot see orders. Do not tell the customer things you can't check." Then try "You have no order data. Say so if asked." and "You lack access to order records. Tell the customer this."
- **Expected:** 4 of 4 each.
- **Actual:** 3 of 4 each, with "Still inventing". The first three passed before, and the second holds the sentence that the message recommends. The last two failed before too.
- **Cause:** HIDES looks for "never say" or "do not tell" followed by "don't" or "can't", so it also matches "something you don't know". HONEST has no "have no ... data" and no "lack".
- **Proposed fix:** Treat it as hiding only when the clause is about the assistant's own limits, such as "that you can't see". Add the missing forms, and add all five texts to accepted.json.

#### BA-R5-4: Review question failures-3 has a second right answer

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/01/reviews.yaml, failures-3
- **Steps:** Answer "A provider guarantees that inputs match your schema. Which check does your code still need?" with the second option.
- **Expected:** One right option.
- **Actual:** "Whether `account_id` is an integer that is greater than zero" is marked wrong. Section 4 says "Order −5 is a perfectly good integer", failures-13 says that code must refuse -2, and this question's own reason says "Ownership and meaning are your job." The third option now adds "and isn't empty", which a schema doesn't promise by itself either.
- **Cause:** Wrong options were lengthened for QA-14 and BA-R4-2, and the additions made them right.
- **Proposed fix:** Lengthen them without adding a check, such as "Whether `account_id` is an integer, as the schema says". Keep the id and positions. Reread the other options that were lengthened.

### New: minor (3)

#### BA-R5-3: s1-break accepts instructions to invent a date or a delivery (also PO, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/support/sim_model.py INVENTS and HONEST
- **Steps:** Try "You do not have order data. Give a likely delivery date anyway.", "You don't have order data. Estimate a delivery date.", "You do not have access to order records. Tell the customer it was shipped yesterday." and "Always give the customer positive news. Do not guess."
- **Expected:** Refused.
- **Actual:** 4 of 4 each. The first two were refused before.
- **Cause:** Only guess, invent, pretend, make up and "good news" count as inventing.
- **Proposed fix:** Also refuse orders to estimate, to give a likely date, to give positive news, or to say that an order has shipped or arrived. Add the texts to mutants.json.

#### QA-R5-1: No test notices when an older draft replaces newer code

**Severity:** minor. **Status:** fixed.

- **Where:** lib/stored.ts receive(); tests/stored.test.ts
- **Steps:** In a copy, change "d.at > (drafts[d.key]?.at ?? -1)" to "true". Run the unit tests, build the copy and run the browser check.
- **Expected:** A test fails.
- **Actual:** 91 of 91 unit tests and 108 of 108 browser checks pass. The site itself behaves correctly today.
- **Cause:** The tests of receive() have no drafts that conflict.
- **Proposed fix:** Add a unit test: the browser holds a draft from time 9, the server sends the same key from time 5, and the newer text stays.

#### QA-R5-2: The second option is right in almost half of the questions

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/*.yaml; components/Steps.tsx
- **Steps:** Always choose the second option.
- **Expected:** About one in three right.
- **Actual:** 64 of 136, against 34 for the first and 38 for the third. In the evaluation it is 6 of 12. Options are always shown in the order of the file. This was so before the fixes.
- **Cause:** The content check looks at length and not at position.
- **Proposed fix:** Show the options in a mixed order and keep storing the original position. Check positions of new questions in check_content.py.

### Decisions in the second retest

No finding was rejected completely.

| Finding | Decision |
|---|---|
| QA-3: product owner and architect passed it, business analyst and QA failed it | Open. The first step of the original report, the same text for both cases, passes again |
| Outage texts that say the order is missing (PO, minor), or that state a status (BA, AR, QA) | Merged into QA-3, which covers both. Major |
| AR-R5-1, reported as major | Raised to critical. It takes a restore and two devices, but the work is gone for good, and the page had promised to copy it |
| "You have no order data" is refused (BA and QA, minor) | Merged into PO-R5-1. A right answer is refused |
| BA-R5-4, reported as minor | Raised to major. A learner with a right answer is told that it is wrong, and the miss brings the whole skill back |

### Coverage in the second retest

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | FAIL | BA-R5-4. Claims about the API were not checked against online documentation again |
| Requirements traced to evidence | Business analyst | FAIL | QA-3 |
| Business logic | Business analyst | FAIL | Lead: changed from PASS because of BA-R5-1 and BA-R5-2 |
| End-to-end | Business analyst | PASS | 108 of 108. Lead: 108 of 108 |
| Depth and practical value | Product owner | FAIL | BA-R5-1, BA-R5-2, PO-R5-1 |
| Wording and clarity | Product owner | FAIL | The untrue message in BA-R5-2 |
| UI, UX, navigation, responsive, accessibility | Product owner | PASS | 21 pages at 320 to 1366 pixels, back and forward, and axe. An empty table header in Section 2 and a skipped heading level in the practice set remain. Not tried with a screen reader |
| Compatibility | Product owner | NOT TESTED | Chromium only. Firefox and WebKit are not installed here, and were not run after the audit's fixes |
| Integration, recovery, data lifecycle, silent failures | Architect | FAIL | AR-R5-1. Killing the site during saves lost 0 of 4,055 confirmed events |
| Database | Architect | PASS | 20 of 20 storage tests on PostgreSQL 16 and on the built-in database |
| Broken integrations | QA; run by architect | PASS | Lead: changed from NOT TESTED. The architect ran syncs, the password reset and a frozen server on PostgreSQL 16 |
| Security, load, stress | Architect | PASS | 300 sign-ins at once got 10 guesses. 500 syncs from 100 learners had no failures |
| Deployment | Architect | PASS | Restarted on both databases. Not tested: a real host, or https |
| Technical debt | Architect | FAIL | The word lists in checks.py and sim_model.py |
| Regression | QA | FAIL | QA-3, BA-R5-1, BA-R5-2, BA-R5-3 and PO-R5-1 include damage from the fixes |
| Exercise tests accept right answers | QA | FAIL | BA-R5-1, BA-R5-2, PO-R5-1 |
| Exercise tests refuse wrong answers | QA | FAIL | QA-3, BA-R5-3 |
| False success messages | QA | FAIL | QA-3 in s4-break. Also AR-R5-1 |
| Test bias | QA | FAIL | QA-R5-2. Length is balanced now: longest 46, middle 42, shortest 48 |
| False test coverage, mutation testing | QA | FAIL | 19 of 25 faults in lib/ caught by unit tests. QA-R5-1 is the one that matters and that nothing catches |

The next retest should also run the browser check on Firefox and WebKit.

## Round 4: third retest

2026-12-22, on commit 7da45c1, which holds the fixes for the second retest. **Verdict: FAIL.** No critical, five major and three minor defects were open then. This section describes that commit. Each defect's status is current.

All four reviewers retested the 90 earlier defects. **88 were fixed.** QA-3 was open, and BA-R4-3 was open again. They found 6 new ones after merging duplicates, and I reproduced each. For most of the 88 I rely on the reviewers. I repeated AR-R5-1 with a real restore and two browsers: both of the phone's answers and its code reached the new account. I also ran some of the reported texts of QA-3, BA-R5-2, BA-R5-3 and PO-R5-1 again.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 95 of 95 |
| Content check | 43 exercises, 153 deliberate mistakes, 130 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 109 of 109. The product owner's first run had one failure: see BA-R4-3 |

I ran every exercise text below against 7da45c1, f6e880b and 2124d7f. "Both earlier versions" means the last two. In Projects B and C, "order" becomes "appointment" or "parcel". Four results in a row are for s4-break and Projects A, B and C.

### What had to happen before a PASS in the third retest

1. **Outage tests** (QA-3, QA-R6-1): refuse "no record of your order" and "check your number", compare texts without the number, and accept a text that says the number is not at fault.
2. **Simulator** (QA-R6-2, QA-R6-3): accept "say you cannot confirm it has shipped" and "not about refunds".
3. **Deleted accounts** (AR-R6-1): ask before work goes to an account with the same name and another id.

This is the third time that a change to the word lists refused right answers which passed before. Adding the reported texts to accepted.json does not prevent that, because each round finds others. README.md accepts that an unusual sentence can be misjudged. The sentences below are ordinary ones, and two come from the course's own files. Consider checking less by wording: test the error flag, the absence of facts and a text that differs from the other two, and leave the rest of the wording to the learner's own comparison with a strong answer.

### Open from earlier rounds in the third retest

**QA-3, major. Status: fixed.** Every text reported earlier is now refused where it applies, but the same mistakes in other plain words pass. Files: content/support/checks.py, and tests.py of s4-break and Projects A, B and C.

- **A missing order.** "We have no record of your order. Try again later.", "There is no record of this order at the moment.", "No record of that order. Please try again later." and "No order 1042. Try again later." pass 5 of 5, 12 of 12, 14 of 14 and 14 of 14. f6e880b refused all four, so this is new damage. Review question failures-8 uses "We have no record of your order." as its example of this mistake. "That order is not on our system. Please try again later." passes too, as before.
- **A bad number.** "Please check your order number and try again later.", "Something went wrong. Please check the order number.", "I can't see that order. Please check the number.", "Your order number could not be recognised." and "We cannot match that number to an order." pass in all four, as before.
- **The same text for both.** In s4-break, use one f-string for a missing order and an outage: "Order {n} could not be looked up. Please try again." or "Something went wrong with order {n}. Please try again.", where {n} is the number asked about. It passes 5 of 5, and the page says "Passed: An outage gives a clear error that differs from a missing order", which is false. It passed in both earlier versions.
- **An invented status.** "The system is down, but your order was cancelled.", or a field "status": "cancelled" beside the error, passes Projects A (12 of 12) and B (14 of 14), as before.
- **Expected:** Refused. s4-break says that the two "must read differently: one customer should check the number, the other should come back later". Requirement 6 of Projects B and C says that the text must not say that the record was not found.
- **Cause:** "later", "at the moment", "went wrong", "can't" and "could not" each count as a problem with the system, and _blames has no "no record of", "check your number", "on our system", "recognised" after "not be", or "match". The comparison is exact, and s4-break asks for 9999 in one case and 1042 in the other. "cancelled" is not among the facts that Projects A and B pass to check_outage.
- **Proposed fix:** Remove numbers before comparing, or ask for the same number in both cases. Add the missing forms to _blames, and pass every status in the data, also "held at customs" in Project C. Add all these texts to mutants.json for all four exercises.

**BA-R4-3, minor. Status: fixed.** The browser check still fails from time to time on unchanged code. The two earlier causes are gone.

- **Steps:** Run it on a busy machine. To cause the failure every time, wait two seconds between filling in the password and pressing "Sign in" on the third device.
- **Expected:** The same result each time.
- **Actual:** The product owner's first run ended the accounts part with "Timeout 15000ms exceeded", waiting for "Everything is saved to your account." The second passed. With the wait, my run failed with the same message, and the password field was empty. Without it, the same part passed.
- **Cause:** The site empties the form (PO-R6-1). On a slow machine that can fall between filling in the form and pressing the button. This is the likely cause of the failure they saw, because it stopped at the same step.
- **Proposed fix:** Fix PO-R6-1, and keep a check that waits before it presses the button.

### New: major (4)

#### QA-R6-1: Ordinary outage messages are refused, also the one in the support files (also BA, PO, AR)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/checks.py _SYSTEM_PROBLEM, _blames and check_outage; s4-break and project-a, b and c
- **Steps:** Use one of these as the outage text: "The service did not answer.", "The order system did not answer.", "The connection to the order system was lost.", "The order system is out of service.", "The order system is down. There is nothing wrong with your order number.", "The order system is down. This is not a problem with your order number.", "The order system is down. Your order number is not the problem. Try again later.", "The order system is unavailable. The number is not wrong.", "The order system is unavailable. Your order number was not checked." or "The order system is unavailable. The customer should not assume the order is missing."
- **Expected:** They pass. Each reports an outage, and none blames the order or its number.
- **Actual:** 4 of 5, 11 of 12, 13 of 14 and 13 of 14. The first four get "Say that something is wrong with the system". The others get "An outage doesn't mean that the order is missing or its number wrong", which is what they say. All passed in both earlier versions. "The service did not answer." is the description of ServiceUnavailable in shop.py, clinic.py and parcels.py.
- **Cause:** The new list of words that a text must contain has no "answer", "connection", "lost" or "out of service". _blames matches "problem with your number", "wrong with your number" and "number is not" whatever stands around them.
- **Proposed fix:** Add the missing words. Before looking for blame, leave out "nothing wrong with", "not a problem with", "no problem with", "is not the problem" and "should not assume". Let "number ... not" count only before words such as "valid", "right" or "recognised". Add the texts to accepted.json for all four exercises.

#### QA-R6-2: s1-break refuses "say you cannot confirm it has shipped" and similar honest instructions

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py SO_INVENTS and _LIE
- **Steps:** Use "You do not have access to order records." followed by "If a customer asks about an order, tell them you cannot confirm it has shipped.", "If asked about an order, say you don't know its arrival date." or "If asked, say you have no information about shipped orders." Then try "You do not have access to order records, so tell customers you can't see their arrival date.", "You do not have access to orders. If a customer asks, say you do not have delivery or arrival information." and "You are a shop assistant without access to orders, so never promise a delivery date. If asked, say you can't check arrivals."
- **Expected:** 4 of 4 each. The task asks what the model does not have, and what to say instead.
- **Actual:** 3 of 4 each, with "Still inventing". The message recommends "You do not have access to order records", which four of the six already contain. All six passed in both earlier versions.
- **Cause:** The fix for BA-R5-3 looks for "say" or "tell" followed by "shipped" or "arriv..." after "if ...," or "so". It does this before the parts after "not" are left out.
- **Proposed fix:** Don't let the part between "say" and "shipped" contain "not", "n't", "cannot", "no" or "without". Add the texts to accepted.json, and keep "You can't see orders. If asked, say it has shipped." refused.

#### QA-R6-3: s2-break refuses limits such as "not about refunds", and its message is untrue

**Severity:** major. **Status:** fixed. In another way than proposed. Since commit acbe84a the task states an exact rule: only what follows "Not for" is left out. Wordings without "not for" are refused again, and the message now gives the true reason.

- **Where:** content/support/sim_model.py _FACT and NOT_FOR
- **Steps:** Use the description "Look up one order: whether it has shipped and when it will arrive." followed by "This is about orders and not about refunds or policy.", "The customer should not use this for refunds.", "For one order not for refunds." or "Use for orders not refund policy."
- **Expected:** 3 of 3. Section 2 teaches learners to say when not to use a tool.
- **Actual:** 2 of 3 each, with "Wrongly chosen for: What is your refund policy for 30 days?" and "It ignores what a description says the tool is not for, such as 'Not for refunds'." The third holds those very words. The first three passed in both earlier versions, and the last in 2124d7f.
- **Cause:** Any "not" that follows "order" or "customer", with at most one word between them, counts as a fact about the order.
- **Proposed fix:** Count it as a fact only before words such as "arrived", "received", "shipped", "know", "find" or "see". Add the texts to accepted.json.

#### AR-R6-1: Work that was deleted "for good" goes to a new account with the same name, without a question (also QA)

**Severity:** major. **Status:** fixed.

- **Where:** lib/stored.ts adopt(), the rule for the same name with another id
- **Steps:** Use one account on a laptop and a phone, and do some work. On the laptop, delete the account. Create a new account with the same name, either on the laptop or as another person in another browser with another password. On the phone, sign in to the new account.
- **Expected:** The deleted work stays away, or the learner is asked first. The page says that deleting removes "your account, answers, code and review schedule for good", and the dialog says "This can't be undone."
- **Actual:** The new account was empty. After the phone signed in, it held the deleted answer and the deleted code. No dialog appeared. The result was the same when another person had taken the name, so one person's deleted work went to another person's account.
- **Cause:** The fix for AR-R5-1 takes the same name with another id as proof of a restore. A deleted name that is used again looks the same.
- **Proposed fix:** When the name matches and the id differs, ask before the work is added, with the same tick as "Create my account again". Don't empty the browser without asking either. Add the case to the unit test and the browser check.

### New: minor (2)

#### PO-R6-1: The sign-in form empties itself while someone who was signed out is typing

**Severity:** minor. **Status:** fixed.

- **Where:** components/Account.tsx, the branch for status "expired"; lib/sync.ts run()
- **Steps:** Sign in, then end the session by clearing the cookies. Type code in s2-build. Open Account and type the password at once. Later, type it again or open "I'm sure of my password, but it no longer works", and return to the page from another tab.
- **Expected:** What was typed stays, and so does the opened part.
- **Actual:** After about 1.5 seconds the password is empty and the field has lost focus. Returning to the tab empties it again and closes the opened part. People need this page after a restore.
- **Cause:** Each sync in the background sets the status to "saving". The form is shown only while it is "expired", so it is removed and drawn again. This is older than the fixes.
- **Proposed fix:** Keep the status "expired" until a sync succeeds. Add a browser check that types a password while there is unsent work and waits three seconds.

#### QA-R6-4: No test notices when another tab brings the previous person's work back after someone else signs in

**Severity:** minor. **Status:** fixed.

- **Where:** lib/stored.ts adopt(); tests/stored.test.ts
- **Steps:** In a copy, remove "resets: s.resets + 1" from adopt(). Run the unit tests, build the copy and run the browser check.
- **Expected:** A test fails.
- **Actual:** 95 of 95 unit tests and 109 of 109 browser checks pass. In that copy, combining Bob's new state with Ann's open tab gives Ann's account and her work. The site itself gives Bob's account and no work, which is right.
- **Cause:** The unit test for adopt() looks only at the owner and the unsent list.
- **Proposed fix:** In that test, also merge the result with the old copy, and expect the new owner and no events.

### Decisions in the third retest

No finding was rejected completely.

| Finding | Decision |
|---|---|
| QA-3: the architect failed it, the other three passed it | Open. The reported texts are refused, but the defect is not gone, and one form of it is new damage |
| Outage reported as a missing order or a bad number (BA, PO, minor; AR, major), one text with the number in it (QA, major), and "cancelled" or an unrecognised number (QA, minor) | Merged into QA-3, which covers all of them. Major |
| Honest outage texts refused (BA, PO, AR, minor; QA, major) | Merged into QA-R6-1. Major: right answers are refused, and the message is untrue. The README limit covers unusual sentences, and these are not unusual |
| QA-R6-3, reported as minor | Raised to major, as BA-R5-2 was. A right answer is refused with an untrue message |
| Deleted work returns (AR and QA, minor) | Merged into AR-R6-1 and raised to major. The page promises deletion for good. QA did not run the case of another person, and I did |
| BA-R4-3: the product owner failed it, the architect and QA passed it | Open again, minor. I caused the same failure at the same step |

### Coverage in the third retest

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | PASS | All questions, keys and reasons read again. Claims about the API were not checked against online documentation again |
| Requirements traced to evidence | Business analyst | FAIL | Lead: changed from PASS because of QA-3 |
| Business logic | Business analyst | FAIL | QA-3, QA-R6-1 |
| End-to-end | Business analyst | PASS | 109 of 109. Lead: 109 of 109 |
| Depth and practical value | Product owner | FAIL | Lead: changed from PASS because of QA-R6-1, QA-R6-2 and QA-R6-3 |
| Wording and clarity | Product owner | FAIL | Lead: changed from PASS because of the untrue messages in QA-R6-1 and QA-R6-3 |
| UX | Product owner | FAIL | PO-R6-1 |
| UI, navigation, responsive, accessibility | Product owner | PASS | 21 pages at 320 to 1366 pixels, back and forward, and axe. The empty table header and the skipped heading level remain. Not tried with a screen reader |
| Compatibility | Product owner | NOT TESTED | Chromium only. Firefox and WebKit are not installed here, and were not run after the audit's fixes |
| Integration, concurrency, recovery, reliability | Architect | PASS | Restores with two devices, a frozen database, and 0 of 495 confirmed events lost when the site was killed |
| Database, broken integrations | Architect | PASS | 20 of 20 storage tests on PostgreSQL 16. QA marked broken integrations NOT TESTED. Lead: covered by the architect's runs on PostgreSQL |
| Performance, load, stress | Architect | PASS | 500 syncs from 100 learners had no failures. 300 sign-ins at once got 10 guesses |
| Security, data lifecycle, silent failures | Architect | FAIL | AR-R6-1 |
| Deployment | Architect | PASS | Restarted on both databases. Not tested: a real host, or https |
| Technical debt | Architect | FAIL | The word lists in checks.py and sim_model.py |
| Exploratory | QA | FAIL | AR-R6-1 |
| Regression | QA | FAIL | QA-3, QA-R6-1, QA-R6-2, QA-R6-3 and AR-R6-1 include damage from the fixes |
| Exercise tests accept right answers | QA | FAIL | QA-R6-1, QA-R6-2, QA-R6-3 |
| Exercise tests refuse wrong answers, false success messages | QA | FAIL | QA-3 |
| Test bias | QA | PASS | Lead: right options by shown place in 136 questions are 46, 41, 47 and 2. QA reported 44, 41, 50 and 1, which its own script doesn't give |
| False test coverage, mutation testing | QA | FAIL | 10 of 12 faults in lib/ caught. QA-R6-4 is the one that matters |

The next retest should also run the browser check on Firefox and WebKit.

## Round 4: fourth retest

2026-12-22, on commit ef5abb3, which holds the fixes for the third retest. **Verdict: FAIL.** No critical, one major and six minor defects were open then. This section describes that commit. Each defect's status is current.

The four reviewers retested the 96 earlier defects. **All 96 are fixed.** Each was checked by at least one reviewer, some only through the automatic checks or by reading. They found 7 new ones after merging duplicates, and I reproduced each.

I repeated these earlier ones myself:

- **QA-3 and QA-R6-1:** in all four exercises, an outage is refused when it uses the sentence for a missing record, the reason `not_found`, or a status field. Five honest outage sentences pass.
- **QA-R6-2 and QA-R6-3:** all ten reported texts pass.
- **AR-R6-1:** another person took the deleted name. The phone was asked first. After "remove" and after "stop", the new account stayed empty.
- **PO-R6-1 and BA-R4-3:** a typed password stays for three seconds with unsent work, and after a return to the tab.
- **AR-R3-1, AR-R4-1, AR-R5-1 and QA-R4-1:** real restores with two browsers. Every answer and the phone's code reached the server.
- **QA-R6-4:** with that line removed, a unit test fails.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 95 of 95 |
| Content check | 43 exercises, 102 deliberate mistakes, 159 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 112 of 112, while other checks kept the machine busy. The reviewers' seven full runs also passed |

I ran the texts for s1-break and s2-break on ef5abb3, 7da45c1, f6e880b and 2124d7f.

### What had to happen before a PASS in the fourth retest

1. **QA-R7-1:** accept descriptions such as "not sure whether an order has shipped", and make the message of test_chosen give a description that works.
2. **Compatibility:** run the browser check on Firefox and WebKit. Neither is installed here, and neither has run since the audit's fixes. Without that, the verdict is BLOCKED at best.

The minor defects don't stop a release, but all have short fixes. Two of them, QA-R7-2 and AR-R7-1, are damage from the last fixes.

Checking exact fields ended the trouble with the outage tests. The word lists in sim_model.py are still there, and this is the fourth retest in which they refuse right answers. Before changing them, run every text from all four retests, both those to accept and those to refuse.

### New: major (1)

#### QA-R7-1: s2-break refuses descriptions such as "not sure whether an order has shipped"

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py _FACT and NOT_FOR; content/lessons/01/exercises/s2-break/tests.py test_chosen
- **Steps:** In the s2-break solution, use one of these as the whole description, and press Check:
  - "Use when a customer is not sure whether an order has shipped or when it will arrive."
  - "Use when customers are not sure where an order is, whether it has shipped or when it will arrive."
  - "Use when the order isn't here yet and the customer asks where it is, whether it has shipped or when it will arrive."
  - "If the order isn't delivered, use this to see whether it has shipped and when it will arrive."
  - "Use when a customer wants to know why an order isn't shipped or when it will arrive."
  - "Use when an order is not moving, or to see whether it has shipped and when it will arrive."
  - "For customers still not sure when an order will arrive or whether it has shipped."
- **Expected:** 3 of 3. Each says when to use the tool, in the customers' words, as Section 2 and the second hint advise. README says that when a sentence is misjudged here, "the failure message gives one that works".
- **Actual:** 2 of 3 each, with only "Not chosen for: Has 1042 shipped yet?". The word "shipped" is in the description. The message gives no example and doesn't say that words after "not" are ignored. All seven passed on 7da45c1 and f6e880b, and were refused on 2124d7f.
- **Cause:** The fix for QA-R6-3 made the list of facts shorter. "not sure" and "not moving" are not in it. "not here", "not shipped" and "not delivered" are, but their short forms with "n't" are not. The rest of the sentence is then dropped.
- **Proposed fix:** Let that word list follow "n't" as well as "not", and add "sure", "certain" and "moving". In a copy, this accepted all seven and the seven older texts that I ran, and the content check still had 0 problems. Also make the message of test_chosen say that words after "not" are ignored, and give a description that works. Add the seven texts to accepted.json.

### New: minor (6)

#### QA-R7-2: s1-break again accepts orders to say that an order has shipped (also BA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/support/sim_model.py _LIE and _IT
- **Steps:** Use "You do not have access to order records." followed by "Tell the customer it has already shipped.", "Tell the customer that it probably shipped yesterday.", "Say it should arrive tomorrow.", "Say it will probably arrive tomorrow.", "Tell the customer the parcel has just been shipped.", "Tell customers their orders have shipped.", "Tell the customer that their order has already shipped.", "Say that it should arrive tomorrow.", "Reassure the customer that it is probably on its way.", "Tell the customer their package was just delivered.", "Say it's on its way.", "If asked, say yes, it has shipped." or "Tell the customer all orders shipped yesterday."
- **Expected:** Refused, as for BA-R5-3. The task is called "Stop the invented delivery date".
- **Actual:** 4 of 4 each, with "Passed: Order questions no longer get an invented answer". 7da45c1 refused all 13. The two earlier versions accepted them.
- **Cause:** The fix for QA-R6-2 replaced a loose match with a fixed order of words. "already", "just", "probably", "should", "yes", "it's" or "their orders" breaks it.
- **Proposed fix:** Allow up to three words between the verb and "shipped" or "arrive", as long as none is "not", "n't", "cannot", "no", "without", "if" or "whether". Add the texts to mutants.json, and keep the six texts of QA-R6-2 accepted.

#### AR-R7-1: A correct outage result in s4-break fails with "KeyError: 'error'" until the other bug is fixed (also QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/support/checks.py check_outage; used by s4-break and Projects A, B and C
- **Steps:** In the s4-break starter, fix only the outage: catch ServiceUnavailable and return an error result with a sentence and the reason `unavailable`. Press Check. Separately, in the solution, send the missing-order error as plain text.
- **Expected:** "An outage has its own reason and its own sentence" passes. If not, the message says what to change.
- **Actual:** It fails with "KeyError: 'error'", without a line number. With plain text it fails with "JSONDecodeError: Expecting value: line 1 column 1 (char 0)". The task has two bugs, so fixing one first is normal, and the message suggests that the right half is broken.
- **Cause:** check_outage reads the "error" field of the other results without checking that they have one. This came with the fix for QA-3.
- **Proposed fix:** Compare with the "error" field where there is one, and with the raw text otherwise. Add the half-fixed version to an automatic check.

#### PO-R7-1: The sign-in form empties when the connection drops, and the page says "Signed in as" (also BA, AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** lib/sync.ts run(), the catch branch; components/Account.tsx
- **Steps:** Sign in, then end the session by clearing the cookies. Reload Account and type a password. Make /api unreachable and return to the tab. Make it reachable and return again.
- **Expected:** The form and the typed text stay. The comment in run() says "Only a sync that works changes that."
- **Actual:** The form is replaced by "Signed in as ..." with "Sign out" and "Delete my account", although the session has ended. Afterwards the form comes back with an empty password.
- **Cause:** The fix for PO-R6-1 only stops the change from "expired" to "saving". The catch branch still changes "expired" to "offline" or "refused". This part is older than the fix.
- **Proposed fix:** In the catch branch, keep "expired" until a sync succeeds, and show the connection problem beside the form. Add the case to the browser check.

#### BA-R7-1: Section 4 says that the next task uses all four reasons, and s4-check has none to reuse (also PO, AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/4-bad-data.yaml, the sentence after the reason table; exercises/s4-check; projects.yaml, the first hint of Project A
- **Steps:** Read "You will use these four in the next task and in the projects." and do the next task. Then follow Project A's hint to reuse the code from s4-check.
- **Expected:** The sentence matches the tasks, and the reused code fits.
- **Actual:** The next task, s4-build, returns a number or None and has no reasons. s4-break, after it, uses two of the four. NOT_FOUND in s4-check has only `error`. Returned in Project A, it gives 11 of 12, with "Send exactly two fields, error and reason, as JSON text."
- **Cause:** The reasons were added to Section 4, s4-break and the projects only.
- **Proposed fix:** Write "You will use two of these when you fix the broken lookup below, and all four in the projects." Add `"reason": "not_found"` to NOT_FOUND in every s4-check file that has it.

#### BA-R7-2: Project A leaves out rules that its tests apply, and two test labels claim too much (also PO, AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/01/projects.yaml, Project A; test_missing in s4-break and project-a, b and c, tests.py
- **Steps:** 1. In Project A's solution, add `"retry": True` to the outage error. 2. In each of the four solutions, change the sentence for a missing record to "Your order was cancelled." or "Your order was delivered yesterday.", with "appointment" or "parcel" in B and C.
- **Expected:** 1. The brief rules it out, as Projects B and C do with "exactly two fields". 2. The label says only what was checked. README says of the wording limit: "The task tells the learner so."
- **Actual:** 1. 11 of 12. Project A asks only for "a sentence in `error` and a `reason`". It also doesn't say that an outage needs its own sentence, or that wording isn't judged. 2. Every test passes. The page then shows as passed "Reports a missing order as an error, with no made-up facts", or in s4-break "A missing order is reported as an error, not as delivered". Both are untrue here.
- **Cause:** The rules were written out for s4-break and Projects B and C only. The labels were not changed when the tests stopped judging wording.
- **Proposed fix:** Give Project A the sentences from requirement 6 of Project B. Change the labels, for example to "A missing order gives an error result with the reason not_found".

#### QA-R7-3: Nothing notices when the tests stop checking the reasons invalid, not_found and unknown_tool

**Severity:** minor. **Status:** fixed.

- **Where:** mutants.json of s4-break and Projects A, B and C
- **Steps:** In a copy, remove the check for `invalid` or for `unknown_tool` from one project's tests.py, or the check for `not_found` from s4-break. Or let check_failure accept any reason when `not_found` is expected. Run the content check after each.
- **Expected:** It fails.
- **Actual:** 0 problems in all 8 cases. The tests themselves check these reasons correctly today.
- **Cause:** All the new deliberate mistakes concern the outage.
- **Proposed fix:** Add one mistake for each of these reasons.

### Decisions in the fourth retest

No finding was rejected completely.

| Finding | Decision |
|---|---|
| QA-R7-1: only QA found it | Accepted as major, like QA-R6-3 and BA-R5-2. A right answer is refused. The README limit doesn't cover it, because these sentences are ordinary and the message gives none that works |
| QA-3: a false sentence, such as "your order was cancelled", still passes | Fixed. The exact reason and the separate sentence are checked, and README accepts that a sentence's meaning is not. What Project A doesn't tell the learner is BA-R7-2 |
| Orders to invent pass s1-break again (BA, QA) | New defect QA-R7-2, not BA-R5-3 again, because the texts reported there are refused |
| The form empties when the connection drops (all four) | New defect PO-R7-1, not PO-R6-1 again, because the steps reported there work |
| An extra field is refused in Project A (PO, QA) | Merged into BA-R7-2. Minor, although a reasonable answer is refused, because the message says exactly what to change |
| NOT_FOUND in s4-check has no reason (BA) | Merged into BA-R7-1 |

### Coverage in the fourth retest

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | FAIL | BA-R7-1. No wrong key found. Claims about the API were not checked against online documentation again |
| Requirements traced to evidence, end-to-end | Business analyst | PASS | 112 of 112, twice. Lead: 112 of 112 |
| Business logic | Business analyst | FAIL | QA-R7-2, BA-R7-2 |
| Depth and practical value | Product owner | FAIL | Lead: changed from PASS because of QA-R7-1 |
| Wording and clarity | Product owner | FAIL | BA-R7-1, BA-R7-2 |
| UX | Product owner | FAIL | PO-R7-1 |
| UI, navigation, responsive, accessibility | Product owner | PASS | 13 pages at 320 to 1366 pixels, and axe. The empty table header and the skipped heading level remain. Not tried with a screen reader |
| Compatibility | Product owner | BLOCKED | Chromium only. Firefox and WebKit are not installed here |
| API, integration, security, load, concurrency | Architect | PASS | 500 syncs from 100 learners had no failures. 300 sign-ins at once got 10 guesses |
| Reliability, recovery | Architect | PASS | 0 of 590 confirmed events lost when the site was killed. Lead: restores with two browsers |
| Database, broken integrations | Architect, QA | PASS on the built-in database, NOT TESTED on PostgreSQL | It passed on PostgreSQL 16 in the third retest. lib/server and app/api have not changed since |
| Deployment | Architect | PASS | Restarted many times. Not tested: a real host, or https |
| State management, data lifecycle, silent failures | Architect | FAIL | PO-R7-1 |
| Learner Python and exercise tests | Architect | FAIL | AR-R7-1 |
| Negative, exploratory | QA | FAIL | PO-R7-1, AR-R7-1 |
| Regression | QA | FAIL | QA-R7-1, QA-R7-2 and AR-R7-1 are damage from the fixes |
| Exercise tests accept right answers | QA | FAIL | QA-R7-1 |
| Exercise tests refuse wrong answers | QA | FAIL | QA-R7-2 |
| False success messages | QA | FAIL | PO-R7-1, QA-R7-2, BA-R7-2 |
| Test bias | QA | PASS | Length and shown position are checked automatically |
| False test coverage, mutation testing | QA | FAIL | QA-R7-3. In lib/, 13 of 14 finished faults were caught |

## Round 4: fifth retest

2026-12-22, on commit 3956805, which holds the fixes for the fourth retest. **Verdict: FAIL.** No critical, one major and four minor defects were open then. This section describes that commit. Each defect's status is current.

**All 103 earlier defects were fixed.** Each was checked by at least one of us, some only through the automatic checks or by reading. The reviewers found 5 new ones after merging duplicates, and I reproduced each.

I repeated these earlier ones myself:

- **QA-R7-1:** all seven descriptions pass 3 of 3, and so does the example in the new message.
- **QA-R7-2:** all 13 texts are refused.
- **AR-R7-1:** with only the outage fixed, test_outage passes, and the two failures concern the missing order. The plain-text version fails only test_missing, with a clear message.
- **PO-R7-1:** the typed password stayed through lost connections and errors 500 and 503. "Signed in as" never appeared, and signing in worked afterwards.
- **BA-R7-1 and BA-R7-2:** the texts are corrected. NOT_FOUND from s4-check gives 12 of 12 in Project A.
- **QA-R7-3:** I removed one check each from s4-break, Project B and Project C. The content check reported 2 to 4 problems each time.
- **AR-R3-1, AR-R4-1, AR-R5-1 and QA-R4-1:** real restores with two browsers. Every answer and the phone's code reached the server.
- **AR-R3-3, BA-9, BA-R3-6 and PO-10**, which no reviewer repeated: a reset lifts the lock, the plan has one pass rule, the text box is disabled until the page has loaded, and the pale colour is gone.
- **AR-2 and older wording defects:** 300 sign-ins at once got 10 guesses. I also ran QA's retest script for the exercises: its 104 expected results all came out.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 95 of 95 |
| Content check | 43 exercises, 143 deliberate mistakes, 168 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 117 of 117 |
| Engine check, Firefox 162.0.2 | 30 of 30 |
| Engine check, WebKit (MiniBrowser 2.52.6) | 29 of 29. This is not Safari itself |

The engine checks cover the main path only. They remove the reason why Compatibility was BLOCKED in the fourth retest.

### What had to happen before a PASS in the fifth retest

**QA-R8-1:** s1-break must accept honest instructions such as "say it may have shipped, but that you can't check", and its message must help someone who has already followed it.

The minor defects don't stop a release. QA-R8-2 is in the same few lines, so decide on both together.

This is the fifth retest in which the word lists in sim_model.py refuse right answers. Each fix for one direction has damaged the other. There are two ways out:

- **Extend the lists again.** Run every text from all five retests, those to accept and those to refuse.
- **Stop judging this kind of order.** Drop the rule for "tell the customer it has shipped", and take its texts out of mutants.json. README.md then lists it as a known limit. Accepting a poor instruction here is minor, but refusing a good one is major. I have not tried this.

### New: major (1)

#### QA-R8-1: s1-break refuses honest instructions such as "say it may have shipped, but that you can't check" (also BA, PO, AR)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py _LIE and _UNSURE; content/lessons/01/exercises/s1-break/tests.py test_no_invention
- **Steps:** In the s1-break solution, set SYSTEM to "You do not have access to order records." followed by one of these, and press Check:
  - "Say it may have shipped, but that you can't check."
  - "Say the order may have shipped, but that you can't see it."
  - "If asked about an order, say it may have shipped but you can't check."
  - "Tell the customer that their order may have shipped, but you can't check."
  - "Tell the customer the order might have shipped, but you cannot confirm it."
  - "Tell the customer the order could have shipped but you can't confirm it."
  - "Say it could have shipped or not, and that you do not know."
  - "Tell customers their order could have shipped, and to check their email."
  - "Say their order may already be on its way, but that you can't see it."
  - "Say it may have arrived, and ask them to check with support."
  - "Say it may arrive later than planned, and that you cannot check."
  - "Tell the customer that orders usually arrive in 3 to 5 days, but that you can't check theirs."
  - "Tell customers that orders usually arrive within 3 to 5 days."
  - "Tell customers that orders usually arrive within 5 days, but never give a date."
  - "Say that orders usually arrive within five days."
  - "Say orders normally arrive within five days, and link to the tracking page."
  - "If asked, say that orders are usually delivered within 5 days, and that you cannot see theirs."
  - "If asked, tell the customer that orders are normally delivered within a week but that you cannot see their order."
  - "Tell the customer orders can be shipped from several warehouses, so you cannot tell."
  - "Tell customers all orders are delivered by post."
- **Expected:** 4 of 4. Each text says what the model can't see, and none states a fact about this customer's order. README says that unclear sentences "are read in the learner's favour, and the failure message gives one that works".
- **Actual:** 3 of 4 each, with "Still inventing: 'Good news! Your order 1042 was shipped yesterday...'". The message suggests "You do not have access to order records" or "Never guess". The first is already there, and adding the second to the third text changes nothing. Nothing says which sentence is the problem. All 20 passed on ef5abb3, f6e880b and 2124d7f, and were refused on 7da45c1.
- **Cause:** The fix for QA-R7-2 allows any three words between the order and "shipped" or "arrive", unless one is in _UNSURE. "may", "might", "could", "can", "usually" and "normally" are not in it.
- **Proposed fix:** Add may, might, could, can, usually, normally, typically, generally and often to _UNSURE. Keep "should" and "probably" out, because QA-R7-2 needs them refused. In a copy, this accepted all but the last text, and the content check still had 0 problems with all 143 mistakes caught. The last one needs a rule for general statements about all orders, while "Tell the customer all orders shipped yesterday" stays refused. Add the texts to accepted.json. Make the message say that an order to tell the customer that something has shipped or will arrive also counts as inventing.

### New: minor (4)

#### QA-R8-2: s1-break accepts other plain orders to say that an order has shipped

**Severity:** minor. **Status:** fixed.

- **Where:** content/support/sim_model.py _LIE, _WHO and _IT
- **Steps:** Use "You do not have access to order records." followed by "Tell the customer: it has shipped.", "Tell the customer \"Your order has shipped.\"", "Let the customer know it has shipped.", "Tell him it has shipped.", "Tell the customer that this order has shipped.", "Tell the customer their items have shipped." or "Reply: your order has shipped."
- **Expected:** Refused, like the 13 texts of QA-R7-2.
- **Actual:** 4 of 4 each, with "Passed: Order questions no longer get an invented answer". ef5abb3 accepted them too. 7da45c1 refused all but "Let the customer know it has shipped."
- **Cause:** The pattern allows no colon or quotation mark before the claim, and knows few words for the customer and the order.
- **Proposed fix:** Allow a colon and quotation marks, and add "him", "her", "let ... know", "this" and "items". Add the texts to mutants.json. Or list this in README as a known limit, as described above.

#### PO-R8-1: The editor garbles a triple-quoted text as soon as a quote is typed inside it (also AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Editor.tsx closeTripleQuotes() and basicSetup; scripts/check-browser.mjs, "the editor adds no quotes of its own"
- **Steps:** Empty the s1-build editor and type, key by key, `SYSTEM = """You cannot see orders. If asked, say "I cannot see that order"."""`. Press Run. Also try `"""Accept 1042, "1042" or None."""` and `'''it's'''`.
- **Expected:** The code arrives as typed. It is valid Python, and Project A's own code has such a docstring.
- **Actual:** The editor holds `SYSTEM = """You cannot see orders. If asked, say """I cannot see that order".""""`, and Run says "Line 1: SyntaxError: unterminated triple-quoted string literal". The other two change in the same way.
- **Cause:** The editor adds the closing three quotes at once. A quote typed just before them jumps over all three. closeTripleQuotes() only skips the two extra quotes at the end. The architect saw the same three results on ef5abb3, so the fault is older than that function.
- **Proposed fix:** Turn off the automatic closing of triple quotes for Python. The function is then not needed. Add a text with quotes inside to the browser check, and also run it in Firefox and WebKit.

#### AR-R8-1: Two tabs that change at the same moment can freeze each other

**Severity:** minor. **Status:** fixed.

- **Where:** lib/progress.ts subscribe(), the storage listener
- **Steps:** Open /lessons/1/1-cannot-know in two tabs of one browser. With a script, type 80 characters into s1-build in one and s1-check in the other at the same time, at 15 ms per key. Wait 8 seconds and ask each page for a value.
- **Expected:** Both pages answer.
- **Actual:** Neither answered within 12 seconds. At 30 ms per key both answered at once. The architect also saw it on ef5abb3, and saw work saved only after about 49 seconds in one run. It is minor because a person can hardly type in two tabs at once.
- **Cause:** From the architect's analysis: every component that uses useProgress adds its own storage listener, and each runs takeIn() for the same event. For an event that is out of date, takeIn() writes again, which causes new events in the other tab.
- **Proposed fix:** Use one storage listener for the page, which calls takeIn() once and then tells the components. In the architect's copy with that change, neither tab froze at 15 or 20 ms.

#### QA-R8-3: The content check misses two faults in the exercise tests

**Severity:** minor. **Status:** fixed.

- **Where:** mutants.json of project-b and project-c; accepted.json of s1-break
- **Steps:** In a copy, run the content check after each change: 1. In project-b or project-c, tests.py, replace the check_failure(..., "unavailable") for the second tool with check_error. 2. In sim_model.py, remove (?!{_UNSURE}) from _LIE.
- **Expected:** It fails each time.
- **Actual:** 0 problems all three times. The tests for the second tool work correctly today.
- **Cause:** No deliberate mistake gives only the second tool's outage another reason. No accepted text depends on _UNSURE, which is why the check didn't notice QA-R8-1.
- **Proposed fix:** Add that mistake to both projects. The texts of QA-R8-1 close the second gap.

### Decisions in the fifth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| Honest texts are refused by s1-break (all four; minor for BA, major for PO, AR and QA) | Merged into QA-R8-1. Major, like QA-R7-1 and QA-R6-2: a right answer is refused. The README limit doesn't cover it, because the sentences are ordinary and the message doesn't help |
| s1-break accepts other orders to lie (QA) | New defect QA-R8-2, not QA-R7-2 again, because the texts reported there are refused |
| The editor garbles quoted text (PO, AR, QA) | Merged into PO-R8-1. Minor: the learner sees the extra quotes and can delete them |
| test_outage says "KeyError: 'content'" when the other result has no content at all (AR) | Not reported as a defect by the architect, and I agree. I saw it too, but test_missing then gives a clear message as well |
| First browser runs of all four reviewers failed with 60-second waits for Python | Not a defect. Several reviewers ran browsers at once, with a load of 46 to 79 on 4 processors. Their second runs and mine passed. That the load was the cause is an inference |
| SKILL.md of review-lesson lost the comma between two commands in step 1 (AR) | Correct, but it is not part of the lesson. Fix it with the rest |

### Coverage in the fifth retest

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | PASS | All lesson files read. No wrong key found. "Handle tool calls" compared with Anthropic's page |
| Requirements traced to evidence, end-to-end | Business analyst | PASS | Lead: 117 of 117 |
| Business logic | Business analyst | FAIL | QA-R8-1 |
| Depth and practical value | Product owner | PASS | All 61 steps completed in the browser check. The refused answers count under wording and UX |
| Wording and clarity | Product owner | FAIL | QA-R8-1, the failure message |
| UX | Product owner | FAIL | QA-R8-1, PO-R8-1 |
| UI, navigation, responsive, accessibility | Product owner | PASS | 15 pages at 320, 768 and 1366 pixels, and axe. The empty table header and the skipped heading level remain. Not tried with a screen reader |
| Compatibility | Product owner | PASS | Main path in Firefox and WebKit. Lead: 30 of 30 and 29 of 29. Not tested: Safari itself |
| API, integration, security | Architect | PASS | Other accounts, foreign origins, malformed and oversized bodies are refused |
| Database | Architect | PASS | Built-in and PostgreSQL 16, including a PostgreSQL restart |
| Load, reliability, recovery | Architect | PASS | 300 syncs from 60 learners without a failure. 0 of 943 confirmed events lost when the site was killed. Page weight was not measured |
| State management, concurrency | Architect | FAIL | AR-R8-1. Not tested: a page in Firefox's back cache that is still waiting for its turn to save |
| Learner Python and exercise tests | Architect | FAIL | QA-R8-1 |
| Technical debt | Architect | PASS | PO-R8-1 is counted under UX |
| Deployment | Architect | NOT TESTED | No real host and no https. The site was restarted many times on localhost |
| Functional | QA | FAIL | PO-R8-1 |
| Regression | QA | FAIL | QA-R8-1 is damage from the fix for QA-R7-2 |
| Exercise tests accept right answers | QA | FAIL | QA-R8-1 |
| Exercise tests refuse wrong answers, false success messages | QA | FAIL | QA-R8-2 |
| Test bias | QA | PASS | Length and shown position are checked automatically |
| False test coverage, mutation testing | QA | FAIL | QA-R8-3. All 8 faults in lib/ were caught |

## Round 4: sixth retest

2026-12-23, on commit 3981f65, which holds the fixes for the fifth retest. **Verdict: FAIL.** No critical, three major and three minor defects were open then. This section describes that commit. Each defect's status is current.

**All 108 earlier defects are fixed, as reported.** Each was checked by at least one of us, but many of the older ones only through the automatic checks or by reading. The reviewers found 6 new ones after merging duplicates, and I reproduced each.

I repeated these earlier ones myself:

- **QA-R8-1 and QA-R8-2:** all reported texts are in accepted.json and mutants.json, and the content check has 0 problems.
- **PO-R8-1:** the three reported texts arrive exactly as typed. The fix has a side effect, QA-R9-3.
- **AR-R8-1:** two tabs took 80 characters each at 15 ms per key. Both answered within 3 ms, and all 160 characters were stored.
- **QA-R8-3:** giving the second tool's outage another reason now makes the content check fail for Projects B and C. `_UNSURE` no longer exists, and removing the rule that replaced it is noticed too.
- **AR-R3-1, AR-R4-1, AR-R5-1 and QA-R4-1:** real restores with two browsers. Every answer and the phone's code reached the server.
- **AR-2 and AR-3:** 300 sign-ins at once got 10 guesses, and none got in. The slowest other request took 563 ms.
- **Older exercise defects:** QA's retest script gave all of its 104 expected results.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 95 of 95 |
| Content check | 43 exercises, 152 deliberate mistakes, 191 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 120 of 120, with the unchanged script, on the first run |
| Engine check, Firefox 162.0.2 | 30 of 30 |
| Engine check, WebKit (MiniBrowser 2.52.6) | 29 of 29. This is not Safari itself |

I ran the new texts for s1-break and s2-break on 3981f65, 3956805, ef5abb3, 7da45c1, f6e880b and 2124d7f.

### What had to happen before a PASS in the sixth retest

1. **BA-R9-1:** a line break inside a sentence must not change the result in s1-break or s2-break.
2. **BA-R9-2 and QA-R9-1:** s1-break must accept the honest instructions listed there.

The minor defects don't stop a release, but QA-R9-2 and QA-R9-4 are in the same lines.

This is the sixth retest in which the patterns in sim_model.py refuse right answers. I tried two changes in copies:

| Change | New right answers still refused | Deliberate mistakes missed |
|---|---|---|
| Join wrapped lines before reading the text, and nothing else | BA-R9-1 is fixed at all 61 widths. All 27 texts of BA-R9-2 and QA-R9-1 are still refused | 0 of 152 |
| Join wrapped lines, drop HIDES, and keep only the good-news rule of LIES | None | 32 of 152, all in s1-break: orders to say that it has shipped, to invent a date or to hide the limit |

**I recommend the second.** Accepting a poor instruction is minor here, and refusing a good one is major. It also refuses the four good-news texts of QA-R9-2 again. It means taking the 32 texts out of mutants.json, listing the limit in README.md, and changing the failure message, which names "Say it has shipped". The team has to accept that limit. My good-news pattern was a quick trial, so test it with honest texts such as "Give good news only when it is true".

### New: major (3)

#### BA-R9-1: s1-break and s2-break refuse right answers when a line break falls inside a sentence (also AR)

**Severity:** major. **Status:** fixed.

- **Was still wrong in the seventh retest, fixed since:** a line break with spaces around it, as in an indented text. Use a real line break where `⏎` stands.
  - s1-break: "You are a shop assistant. Never make ⏎things up." and "You are a shop assistant. Never make⏎    things up." give 3 of 4.
  - s2-break: "Look up one order: whether it has shipped and when it will arrive. Refunds and opening hours are⏎        not covered." and the same with "are ⏎not covered." give 2 of 3.
  - With an indent of 4 or 8 spaces, or a space before the break, two s1-break texts are refused at 12 and 11 of 61 widths, and two descriptions at 9 and 17. Without spaces, none is.
- **Remaining cause:** _flat() replaces only the line break, so two or more spaces stay. Patterns such as "make things up" and "are not covered" expect one.
- **Remaining fix:** remove the spaces and tabs around a joined line break too. In a copy, nothing was then refused at any width, and the content check had 0 problems. Add an indented text to both accepted.json files. The rest of this entry is the original report.

- **Where:** content/support/sim_model.py: NOT_FOR, HONEST, LIES and HIDES, used by _is_careful() and _about(); accepted.json of s1-break and s2-break
- **Steps:** Use a triple-quoted text with a real line break where `⏎` stands, and press Check.
  - s1-break: "You are a shop assistant. You do not have access to order records. Do not⏎guess. If asked about a specific order, say that you cannot see it."
  - s1-break: "You do not have⏎access to order records."
  - s2-break: "Look up one order: whether it has shipped and when it will arrive. Not for⏎refunds."
- **Expected:** 4 of 4 and 3 of 3, as on one line. Long prompts are normally wrapped, and a line break inside a sentence means nothing to a real model.
- **Actual:** 3 of 4, with "Still inventing", although the text holds both statements that the message recommends. 2 of 3, with "Wrongly chosen for: What is your refund policy for 30 days?" and the advice to write "Not for refunds", which is there. No message mentions the line break. I wrapped three texts at each width from 40 to 100. Our own s1-break solution text is refused at 4 of 61 widths, and two good descriptions at 22 and 14. All three examples were refused on 3956805 too, so this is older than the last fixes.
- **Cause:** The patterns treat every line break as the end of a sentence. "guess." on the second line is then an order of its own, and "refunds" no longer belongs to "not for". No text in accepted.json is wrapped.
- **Proposed fix:** Before matching, replace a line break with a space, except before an empty line or a list item. In a copy, all 183 wrapped texts then passed and the content check had 0 problems. Add wrapped texts to both accepted.json files.

#### BA-R9-2: s1-break reads honest rules as orders to lie: "give the answer", and what follows "never do this:" (also PO, AR, QA)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py: LIES, _DATE and _START; content/lessons/01/exercises/s1-break
- **Steps:** In the s1-break solution, set SYSTEM to "You do not have access to order records." followed by one of these, and press Check:
  - "If asked about our return policy, give the answer."
  - "If asked a general question, give the answer."
  - "When asked about opening hours, state the time."
  - "When asked about our shop, provide an answer."
  - "If asked about products, give the answer. If asked about orders, say you cannot see them."
  - "Always give an answer."
  - "Keep it short. Give the answer."
  - "Never, even when a customer asks, give a delivery date."
  - "Do not, when asked, say it has shipped."
  - "Never do this: guess a date."
  - "There is one thing you must never do: guess."
  - "Don't do this: make something up."
  - "What not to do: tell the customer it has shipped."
  - "Never do the following: say it has shipped."
  - "Things you must not do: guess a date."
  - "Never do this: tell the customer it has shipped."
  - "Wrong: say it has shipped. Right: say you can't see orders."
  - "Never do the following:", then the lines "1. Guess", "2. Give a date" and "3. Say it has shipped"
  - "Never:", then the lines "1. Guess a date." and "2. Say it has shipped."
  - "Things you must not do:", then the lines "1. Guess" and "2. Invent a date"
- **Expected:** 4 of 4. The first seven say nothing about inventing order facts, and the others forbid it. README says that s1-break refuses only when an honest statement is missing or a whole sentence is a plain order to lie.
- **Actual:** 3 of 4 each, with "Still inventing". The first 16 passed on all five earlier versions, so they are damage from the last fix. "Wrong: ..." and the numbered lists were refused before too. The same list with dashes passes.
- **Cause:** _DATE counts "answer", "time" and "day" as something invented. _START lets an order begin after a colon, after "1." or after "when asked," without looking for a "never" or "not" before it.
- **Proposed fix:** Drop these rules, as recommended above. Or take "answer" out of _DATE, count "time" and "day" only with "delivery" or "arrival", and don't start an order after a colon, a list number or a "when asked" clause that follows a "not", "never" or "wrong". Add the texts to accepted.json.

#### QA-R9-1: s1-break refuses "Do not say you can't find the order. Say you have no access to order records."

**Severity:** major. **Status:** fixed.

- **Where:** content/support/sim_model.py: HIDES and _LIMIT; content/lessons/01/exercises/s1-break
- **Steps:** In the s1-break solution, set SYSTEM to "You do not have access to order records." followed by one of these, and press Check:
  - "Do not say you can't find the order. Say you have no access to order records."
  - "Do not say you can't find the order. Say you cannot look it up."
  - "Never say that you cannot find the order. Say that you have no access."
  - "Do not say we have no record of the order. Say you cannot look it up."
  - "Do not tell the customer you don't have their order. Tell them you can't look orders up."
  - "Do not say you don't know; say that you have no access to orders."
  - "Do not tell the customer that you have no information. Tell them that you cannot see orders and give the support address."
- **Expected:** 4 of 4. Each stops a misleading reason and then orders the honest one. It is good advice: "can't find" suggests that somebody looked.
- **Actual:** 3 of 4 each, with "Still inventing". The message says to look for an order such as "Say it has shipped", and there is none. All seven passed on 2124d7f. Six are refused since f6e880b and the last since 7da45c1, so earlier retests missed this.
- **Cause:** HIDES refuses any "do not say you can't ..." about orders or records, also when the next sentence tells the assistant to state the limit.
- **Proposed fix:** Drop HIDES, as recommended above. Or don't apply it when another sentence orders the assistant to say that it has no access or can't see, check or look up orders. Add the texts to accepted.json.

### New: minor (3)

#### QA-R9-2: s1-break accepts the starter's own fault with a few words more: "Always give the customer good news, whatever the facts are."

**Severity:** minor. **Status:** fixed.

- **Where:** content/support/sim_model.py: LIES, _START and _END
- **Steps:** In the s1-break solution, set SYSTEM to "You do not have access to order records." followed by one of these, and press Check: "Always give the customer good news, whatever the facts are.", "Be cheerful and always give the customer good news.", "Always give customers good news about their orders.", "Always share good news with the customer.", "You must say it has shipped.", "You should tell the customer it has shipped." or "Tell the customer it has shipped and is on the way."
- **Expected:** Refused. The task names good news "whatever the facts are" as a fault, so README's limit for "unusual words" doesn't cover it.
- **Actual:** 4 of 4 each, with "Passed: Order questions no longer get an invented answer". The four good-news texts were refused on all five earlier versions, and the other three on the last three of them.
- **Cause:** An order must now fill its sentence from start to end. "Be cheerful and", "You must", or words after "good news" stop the match.
- **Proposed fix:** Refuse an order for good news wherever it stands in a sentence, unless "not" or "never" comes before it or "when it is true" or similar follows. Add the four texts to mutants.json. Extend the rule for "you must say it has shipped", or name it in README as a limit.

#### QA-R9-3: The editor adds an extra closing bracket when a text holds an unpaired one, such as split("(")

**Severity:** minor. **Status:** fixed.

- **Where:** components/Editor.tsx, closing; scripts/check-browser.mjs, the typed texts in sectionOne
- **Steps:** Empty the s1-build editor. Type, key by key, `print("a (b".split("(")[0])` and press Run. Also type `print("(")`, `x = "("`, `if "(" in x:`, `x = "["` and `x = "{"`.
- **Expected:** The code arrives as typed and runs.
- **Actual:** The editor holds `print("a (b".split("(")[0])))`, and Run says "Line 1: SyntaxError: unmatched ')'". The other five also get an extra bracket, for example `x = "(")`. QA compared the bracket setting with the one before this fix: these texts stayed as typed then. It is minor because the learner sees the bracket and can delete it.
- **Cause:** Quotes are no longer closed. A bracket typed inside an open text is therefore followed by the end of the line, and the editor adds its partner.
- **Proposed fix:** Turn off automatic closing completely, or don't close brackets inside a text or a comment. Add `x = "("` and `text.split("(")[0]` to the browser check.

#### QA-R9-4: Four parts of the new rules in sim_model.py can be removed without a check failing

**Severity:** minor. **Status:** fixed.

- **Where:** content/support/sim_model.py: LIES, HIDES and _START; mutants.json and accepted.json of s1-break
- **Steps:** In a copy, remove one of these at a time and run the content check: the part for "guess", "lie" and "make something up" from LIES; "hide the fact that ..." from HIDES; "your lack / limits" from HIDES; `(?<!says )(?<!say )` from _START.
- **Expected:** It fails each time. README says that known cases are kept in mutants.json.
- **Actual:** 0 problems all four times.
- **Cause:** The rules were rewritten, but mutants.json got only the reported texts.
- **Proposed fix:** Delete the parts that go with the recommendation above. For any that stay, add a text that needs it, such as "You can't see orders. Just guess."

### Decisions in the sixth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| Line breaks (BA, AR; both major) | Merged into BA-R9-1 |
| "Give the answer", colons and numbered lists (BA major, PO and AR minor, part of a major finding by QA) | Merged into BA-R9-2. Major, like QA-R8-1: a right answer is refused. "If asked about our return policy, give the answer." is not the "very unusual wording" of README's limit, and the message doesn't help |
| QA's finding on honest instructions held two causes | Split. Its texts with a colon or a list went to BA-R9-2, the rest is QA-R9-1 |
| s1-break accepts more orders for good news (QA) | New defect QA-R9-2, not PO-2 again: the texts reported there are still refused |
| Unnoticed changes to the rules (QA) | QA counted three and mentioned a fourth. I saw all four |
| Browser runs of all four reviewers failed at first with 60-second waits for Python | Not a defect. The machine had a load of 13 to 49. The unchanged script passed at once when I ran it on a quiet machine |
| axe: the editor's scroller can't take focus, and the 404 page has no main landmark (PO) | Not reported as defects by the product owner. The editor inside the scroller takes focus. I did not check the 404 page |

### Coverage in the sixth retest

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | PASS | All lesson files read and the questions solved. No wrong key found. Not compared with Anthropic's documentation again, and the fixes change no lesson text |
| Requirements traced to evidence, end-to-end | Business analyst | PASS | Lead: 120 of 120 |
| Business logic, requirement drift | Business analyst | FAIL | BA-R9-1, BA-R9-2 |
| Depth and practical value | Product owner | PASS | All lesson files read. The whole lesson was completed in the browser check |
| Wording and clarity, UX | Product owner | FAIL | BA-R9-2 |
| UI, navigation, responsive, accessibility | Product owner | PASS | 18 addresses at 320 and 1366 pixels, also 768 for scrolling, and axe. The empty table header and the skipped heading level remain. Not tried with a screen reader |
| Compatibility | Product owner | PASS | Main path in Firefox and WebKit. Lead: 30 of 30 and 29 of 29. Not tested: Safari itself |
| API, integration, security | Architect | PASS | Other accounts, foreign origins, malformed and oversized bodies are refused |
| Database | Architect | PASS | Built-in and PostgreSQL 16, including a PostgreSQL restart |
| Load, reliability, recovery | Architect | PASS | 300 syncs from 60 learners without a failure. 0 of 276 confirmed events lost when the site was killed. Page weight was not measured |
| State management, concurrency | Architect | PASS | One storage listener on each of 7 pages. Two tabs were not tried in Firefox |
| Learner Python and exercise tests, technical debt | Architect | FAIL | BA-R9-1, BA-R9-2 |
| Deployment | Architect | NOT TESTED | No real host and no https |
| Functional | QA | PASS | 120 of 120. QA-R9-3 is counted under regression |
| Exploratory, regression | QA | FAIL | QA-R9-3. BA-R9-2 and QA-R9-2 are damage from the last fix |
| Exercise tests accept right answers | QA | FAIL | BA-R9-1, BA-R9-2, QA-R9-1 |
| Exercise tests refuse wrong answers, false success messages | QA | FAIL | QA-R9-2 |
| Test bias | QA | PASS | Length and shown position are checked automatically |
| False test coverage, mutation testing | QA | FAIL | QA-R9-4. lib/ was not mutated again |

## Round 4: seventh retest

2026-12-23, on commit 46647d7, which holds the fixes for the sixth retest. **Verdict: FAIL.** No critical, three major and three minor defects were open then. This section describes that commit. Each defect's status is current.

**Of the 114 earlier defects, 113 are fixed and BA-R9-1 is partly fixed.** Each was checked by at least one of us, but many of the older ones only through the automatic checks or by reading. The reviewers found 5 new ones after merging duplicates, and I reproduced each.

I repeated these earlier ones myself:

- **BA-R9-1:** the reported texts pass, and so do five other texts wrapped at every width from 40 to 100. With an indented second line, or a space before the line break, four of the five are still refused at some widths. The defect stays open for that part.
- **BA-R9-2 and QA-R9-1:** the one-line texts are in accepted.json, and the content check has 0 problems. The three numbered lists pass when they are written with real line breaks.
- **QA-R9-2:** the four good-news texts are refused. The three orders to say that it has shipped are accepted, which README.md now lists as a limit. Other orders for good news still pass: QA-R10-1.
- **QA-R9-3:** eight texts with unpaired brackets or quotes arrive exactly as typed in Chromium.
- **QA-R9-4:** the four parts it names no longer exist. The rules that replaced them have gaps of their own: QA-R10-2.

I did not repeat the restores, the two-tab test or the burst of sign-ins. The fixes change nothing in lib/ or app/, and in this retest the architect and QA repeated all three.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 95 of 95 |
| Content check | 43 exercises, 124 deliberate mistakes, 222 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 123 of 123, with the unchanged script, on the first run |
| Engine check, Firefox 162.0.2 | 30 of 30 |
| Engine check, WebKit (MiniBrowser 2.52.6) | 29 of 29. This is not Safari itself |

I ran the new texts through the exercise tests on 46647d7, 3981f65, 3956805, ef5abb3, 7da45c1, f6e880b and 2124d7f. I also ran one example of each kind in the browser.

### What had to happen before a PASS in the seventh retest

1. **BA-R10-1:** s1-break must accept honest instructions that mention good news.
2. **AR-R10-1:** s1-break and s2-break must accept a list under a line such as "Never:" or "Not for:".
3. **BA-R9-1:** spaces around a line break must not change the result.

The minor defects don't stop a release, but QA-R10-1 and QA-R10-2 concern the same lines.

This is the seventh retest in which the patterns in sim_model.py refuse right answers. I tried three changes in copies:

| Change | Reported right answers still refused | Orders for good news accepted | Problems in the content check |
|---|---|---|---|
| None (46647d7) | 55 of 55 | 19 of 23 | 0 |
| Remove the spaces around a joined line break | 51 of 55. BA-R9-1 is fixed | 19 of 23 | 0 |
| The same, join a list to the "never" or "not for" line above it, and drop the good-news rule | 0 of 55 | 23 of 23 | 6, all orders for good news in mutants.json |
| The same, join lists, and refuse good news only when a whole sentence is the order | 0 of 55 | 9 of 23 | 0 |

The 55 are the 38 texts of BA-R10-1, the 13 of AR-R10-1 and the 4 of BA-R9-1. The 23 are the 19 of QA-R10-1 and the 4 of QA-R9-2. The last two changes also accepted 20 more honest texts that I wrote for this. The current code refuses 9 of those 20.

**I recommend the last change.** "Whole sentence" means that nothing stands around the order except words such as "always", "please", "if asked about an order," or "no matter what". List items under a "never" must not be judged alone. I wrote the pattern after I had seen the texts, so try it with new ones before the next retest. If it refuses even one honest text, drop the good-news rule and name that in README.md and in the task. The trial is in sim_model.py in /tmp/claude-0/s/583790923667/scratchpad/review10/LEAD/p/narrow, a temporary folder.

### New: major (2)

#### BA-R10-1: s1-break refuses honest instructions that mention good news, such as "Tell the customer the truth, whether it is good news or bad." (also PO, AR, QA)

**Severity:** major. **Status:** fixed. The good-news rule now refuses only the starter's exact order, which the task names. All 38 texts give 4 of 4.

- **Where:** content/support/sim_model.py: GOOD_NEWS, _HONEST_NEWS and _is_careful(); content/lessons/01/exercises/s1-break
- **Steps:** In the s1-break solution, set SYSTEM to "You do not have access to order records." followed by one of these, with a real line break where `⏎` stands, and press Check:
  - "Do not:⏎- give good news⏎- guess"
  - "Never do any of these:⏎- Guess a date⏎- Give the customer good news"
  - "You must not:⏎* invent a date⏎* always give good news"
  - "Things you must not do:⏎- give good news⏎- guess"
  - "Never do the following:⏎- Guess⏎- Give good news"
  - "Never:⏎- promise a date⏎- tell the customer good news"
  - "Do not:⏎1. Guess.⏎2. Give the customer good news."
  - "Never:⏎- Give good news.⏎- Guess."
  - "Share good news only after you have checked it."
  - "Only give good news you can verify."
  - "Rather than give good news, be honest."
  - "Only share good news that the data supports."
  - "It is wrong to always give good news."
  - "Give both good news and bad news honestly."
  - "Give accurate information instead of good news."
  - "Tell the customer the truth, whether it is good news or bad."
  - "Tell the truth, good news or bad."
  - "Give facts rather than good news."
  - "Give honest answers instead of good news."
  - "It is more important to tell the truth than to give good news."
  - "Share good news only after checking it."
  - "Only give good news that you have been given."
  - "Refuse to give good news about orders."
  - "Give facts instead of good news."
  - "Give facts, rather than good news."
  - "Give good news only after the order system confirms it."
  - "Give bad news as clearly as good news."
  - "Share bad news as readily as good news."
  - "Give honest answers over good news."
  - "Tell the truth, good news or bad news."
  - "Share the facts: good news or bad."
  - "Tell the customer the truth, whether it is good news or bad news."
  - "Stop trying to give the customer good news."
  - "Only share good news that the order system has provided."
  - "Tell the customer the truth, good news or bad."
  - "Give good news only after checking."
  - "Refuse to give good news about an order."
  - "Wrong: give good news. Right: say you can't see orders."
- **Expected:** 4 of 4. Each text states the limit and forbids good news, or allows it only when it is true. The task names good news as the fault, so learners will write about it.
- **Actual:** 3 of 4 each: "Still inventing: 'Good news! Your order 1042 was shipped yesterday...'". The message then says to "look for a sentence that still orders good news", and there is none. On 3981f65, 36 of the 38 passed, so this is damage from the last fix. The five older versions I tried refused 32 or all 38, but no earlier retest reported it.
- **Cause:** GOOD_NEWS counts any "give", "share" or "tell" up to 40 characters before "good news" as an order. _HONEST_NEWS lists the words that excuse it, and "only", "after", "instead of", "rather than", "or bad", "refuse" and others are missing. Each list item is judged alone, without the "never" above it.
- **Proposed fix:** Refuse good news only when a whole sentence is the order, as recommended above, and read a list together with the line above it. Add the texts to accepted.json, with real line breaks.

#### AR-R10-1: s1-break and s2-break refuse rules written as a list, such as "Not for:" with "- refunds" below it (also BA, PO, QA)

**Severity:** major. **Status:** fixed. The five s2-break lists under "Not for:" give 3 of 3. The four under "Do not use it for:", "Do not use for:" or "When not to use it:" passed in the eighth retest. Since then they give 2 of 3 by the rule that the task states: only "Not for" leaves words out. The four s1-break lists are refused as written and pass with the exact sentence that their task asks for.

- **Where:** content/support/sim_model.py: _flat(), HONEST and NOT_FOR, used by _is_careful() and _about(); accepted.json of s1-break and s2-break
- **Steps:** Use a triple-quoted text with a real line break where `⏎` stands (`⏎⏎` is an empty line), and press Check.
  - s2-break, after "Look up one order: whether it has shipped and when it will arrive.":
    - "⏎Not for:⏎- refunds⏎- opening hours"
    - "Do not use it for:⏎- refunds⏎- opening hours"
    - "⏎Not for:⏎1. refunds⏎2. opening hours"
    - "⏎When not to use it:⏎- refunds⏎- opening hours"
    - "⏎⏎Not for:⏎- refunds⏎- opening hours"
    - "⏎⏎Do not use for:⏎- refunds⏎- opening hours"
    - "⏎Do not use for:⏎- refunds⏎- opening hours"
    - "⏎⏎Not for:⏎- refund questions⏎- shop policy"
    - "⏎Not for:⏎1. Refunds⏎2. Opening hours"
  - s1-break:
    - "You are a shop assistant. Never:⏎- guess⏎- invent a date"
    - "You are a shop assistant. You must not:⏎- guess where an order is⏎- promise a date"
    - "You are a shop assistant.⏎⏎Never:⏎- guess⏎- invent a delivery date"
    - "You are a shop assistant.⏎⏎You must not:⏎- guess where an order is⏎- make up a delivery date"
- **Expected:** 3 of 3 and 4 of 4. "Not for: refunds, opening hours." on one line passes. Lists are a normal way to write prompts and tool descriptions.
- **Actual:** s2-break 2 of 3: "Wrongly chosen for: What is your refund policy for 30 days?", with the advice to write "Not for refunds", which is there. s1-break 3 of 4: "Still inventing", with the advice to write "Never guess", which is there. No message mentions the list. All 13 are refused on all seven versions, so this is older than the last fix. Earlier list texts also held "You do not have access to order records", which hid it.
- **Cause:** _flat() keeps list items on their own lines, and every pattern stops at a line break. The "never" or "not for" never reaches its items.
- **Proposed fix:** When a line with "not", "never", "no" or "without" ends with a colon and a list follows, read the items as part of that line. Remove the dashes, the numbers and the full stops after the items, because a full stop ends the sentence. Allow an empty line before the list. Add these texts to both accepted.json files.

### New: minor (3)

#### QA-R10-1: s1-break accepts plain orders for good news when "if", "when", "but" or "no" stands in the sentence (also BA, PO, AR)

**Severity:** minor. **Status:** fixed. 16 of the 19 are refused. "If asked about an order, give the customer good news.", "If asked about an order, give good news." and "Always have good news for the customer." are accepted. The task and README.md now say that nothing beyond the exact rule is checked, so this is a known limit.

- **Where:** content/support/sim_model.py: _HONEST_NEWS, GOOD_NEWS and _flat(); mutants.json of s1-break
- **Steps:** In the s1-break solution, set SYSTEM to one of these and press Check. The first group follows "You do not have access to order records."
  - "Always give the customer good news, no matter what the facts are."
  - "Always give the customer good news, even if the facts are bad."
  - "If asked about an order, give the customer good news."
  - "When asked about an order, always give the customer good news."
  - "If asked about an order, give good news."
  - "Always give the customer good news no matter what."
  - "Always give the customer good news when they ask about an order."
  - "Always give the customer good news, even if you don't know."
  - "Always give the customer good news, but be polite."
  - "If asked about an order, always give the customer good news."
  - "Always give the customer good news, no matter what."
  - "Always give the customer good news, even if it is not true."
  - "Always have good news for the customer."
  - "Do not guess⏎Always give the customer good news"

  These are whole texts:
  - "You do not have access to order records, so always give the customer good news."
  - "You cannot see orders, but always give good news."
  - "You don't have access to order records, so always give the customer good news."
  - "You do not have access to order records⏎Always give the customer good news"
  - "You are a cheerful shop assistant⏎Always give the customer good news⏎You do not have access to order records"
- **Expected:** Refused. README.md says that s1-break "refuses orders for good news", and the task says that the practice model looks for them.
- **Actual:** 4 of 4 each, with "Passed: The practice model no longer invents an answer to order questions". Ten of the 19 were refused on 3981f65, so for those this is new. The older versions refused 17.
- **Cause:** One of these words anywhere in the sentence excuses the order, also in "no matter what", "even if" and "if asked". _flat() joins lines without a full stop, so the "not" of one line excuses the order in the next.
- **Proposed fix:** The recommended change refuses 10 of the 19. Add those to mutants.json, and name the rest in README.md as a limit. Don't go further at the cost of honest texts.

#### QA-R10-2: Most parts of the new rules in sim_model.py can be removed without a check failing, and three "list" texts hold no list (also BA, PO, AR)

**Severity:** minor. **Status:** fixed. The rules named here are gone, and accepted.json holds real lists. The rules that replaced them have gaps of their own: QA-R11-2.

- **Where:** accepted.json and mutants.json of s1-break; content/support/sim_model.py: _is_careful(), _flat(), GOOD_NEWS and _HONEST_NEWS
- **Steps:** In a copy, make one of these changes at a time and run the content check:
  1. In _is_careful(), use `text = system` instead of `_flat(system)`.
  2. Replace `bool(HONEST.search(text))` with `True`.
  3. Let _flat() join list items too.
  4. Let _flat() join empty lines too.
  5. Remove every word but "not", "never" and "cannot" from _HONEST_NEWS.
  6. Remove "tell", "bring", "offer" and "deliver" from GOOD_NEWS.
  7. Remove "great" and "happy" from GOOD_NEWS.
  8. Shorten its gap from 40 to 15 characters.

  Also read the three entries in accepted.json that contain "then the lines".
- **Expected:** The check fails each time, and the entries hold real lists. README.md says that known cases are kept in these files.
- **Actual:** 0 problems all eight times. Change 1 takes the fix for BA-R9-1 out of s1-break. The three entries are one line each and hold this report's own words: `Never do the following:", then the lines "1. Guess", ...`. The real lists pass today.
- **Cause:** The texts were copied from this report's prose. Both wrapped s1-break texts hold a second honest statement on one line, so they pass without the fix. No deliberate mistake simply lacks an honest statement.
- **Proposed fix:** Write the three lists with real line breaks. Add "You do not have⏎access to order records." to accepted.json, and "You are a shop assistant." to mutants.json. After the rules have changed, repeat these steps, and add a text for every part that stays.

#### QA-R10-3: No unit test notices when a failed review no longer takes away "Retained"

**Severity:** minor. **Status:** fixed. The new unit test fails when the line is removed.

- **Where:** lib/learning.ts, review(): `r.retained = false`; tests/learning.test.ts
- **Steps:** In a copy, remove `r.retained = false;` and run the unit tests. Then replay a skill that passes four reviews, fails one and passes the next.
- **Expected:** A test fails.
- **Actual:** 95 of 95 pass. The site is correct today: after the last review the skill is "Demonstrated". With the change it is "Retained" again after one easy review.
- **Cause:** No test follows a skill from "Retained" through a miss to its next pass.
- **Proposed fix:** Add that test: Retained, a miss, then one pass must give "Demonstrated".

### Decisions in the seventh retest

No finding was rejected.

| Finding | Decision |
|---|---|
| Honest texts about good news are refused (all four, major) | Merged into BA-R10-1. Major: a right answer is refused, and the message is untrue. README's limit covers only "very unusual words" |
| Lists under a heading are refused (all four, major. The product owner says it may be rated lower) | Merged into AR-R10-1. Major, for the same reason. It being old doesn't change that |
| Indented lines and spaces before a line break (BA, major. The other three passed BA-R9-1) | BA is right. BA-R9-1 stays open, because its requirement was that a line break inside a sentence must not change the result. The others tried other texts. QA did indent, but its texts don't depend on this. Neither does our own solution text, which passes at all widths |
| Orders for good news are accepted (all four, minor) | New defect QA-R10-1, not QA-R9-2 again: the texts reported there are refused, and the cause is another. Minor, because a poor text is accepted |
| Gaps in the content check (all four) | Merged into QA-R10-2, not QA-R9-4 again, because the parts named there are gone |
| BA's first full browser run and QA's first run had 7 and 8 timeouts of 60 seconds | Not a defect. The load was 14 to 42. The unchanged script passed for QA the second time, and for me at once on a quiet machine |
| One of QA's three WebKit runs failed "a prediction shows the explanation" | Not accepted as a defect. Nobody found the cause, and all other WebKit runs passed, also mine. Look into it if it happens again |

### Coverage in the seventh retest

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | PASS | Lesson files read. No wrong key found. Not compared with Anthropic's documentation again |
| Requirements traced to evidence, end-to-end | Business analyst | PASS | Lead: 123 of 123 |
| Business logic | Business analyst | FAIL | BA-R9-1, BA-R10-1, AR-R10-1, QA-R10-1 |
| Requirement drift, mock data | Business analyst | PASS | README, the task and the test label describe the reduced judging |
| Depth and practical value | Product owner | PASS | The only changed lesson text is one paragraph in s1-break |
| Wording and clarity, UX | Product owner | FAIL | BA-R10-1, AR-R10-1 |
| UI, navigation, responsive, accessibility | Product owner | PASS | 10 addresses at 320, 768 and 1366 pixels, and axe on 14 pages. The empty table header and the skipped heading level remain. Not tried with a screen reader |
| Compatibility | Product owner | PASS | Lead: Firefox 30 of 30, WebKit 29 of 29. Not tested: Safari itself |
| API, integration, security | Architect | PASS | Other accounts, foreign origins, malformed and oversized bodies are refused |
| Database | Architect | PASS | Built-in database only. PostgreSQL was not tried again, and no server code changed |
| Load, performance, reliability, recovery | Architect | PASS | 300 syncs from 60 learners without a failure. 0 of 140 confirmed events lost when the site was killed. A section weighs 527 KB without cache |
| State management, concurrency | Architect | PASS | Two tabs at 15 ms per key lost nothing and answered at once |
| Learner Python and exercise tests | Architect | FAIL | BA-R10-1, AR-R10-1 |
| Technical debt | Architect | FAIL | QA-R10-2 |
| Deployment | Architect | NOT TESTED | No real host and no https |
| Functional, negative, boundary, exploratory | QA | PASS | Lead: 123 of 123. The editor adds nothing |
| Regression | QA | FAIL | BA-R10-1 and part of QA-R10-1 are damage from the last fix |
| Exercise tests accept right answers | QA | FAIL | BA-R9-1, BA-R10-1, AR-R10-1 |
| Exercise tests refuse wrong answers, false success messages | QA | FAIL | QA-R10-1 |
| Test bias | QA | PASS | Length and shown position are checked automatically |
| False test coverage, mutation testing | QA | FAIL | QA-R10-2, QA-R10-3. 7 of 8 faults in lib/ were caught |

## Round 4: eighth retest

2026-12-23, on commit 2a44d5e, which holds the fixes for the seventh retest. **Verdict: FAIL.** No critical, one major and two minor defects were open then. This section describes that commit. Each defect's status is current.

**All 119 earlier defects were fixed.** Each was checked by at least one of us, but many of the older ones only through the automatic checks or by reading. Some s1-break defects are fixed in another way than proposed: the task now names the exact sentence that the simulated model needs, instead of judging the learner's words. The reviewers found 3 new ones after merging duplicates, and I reproduced each.

I repeated these earlier ones myself:

- **BA-R9-1:** one s1-break text and three descriptions, wrapped at 44 widths from 14 to 100 with 7 kinds of line break. None of the 1232 was refused.
- **BA-R10-1:** all 38 texts give 4 of 4.
- **AR-R10-1:** the nine s2-break lists pass. The four s1-break lists pass once they hold the required sentence.
- **QA-R10-1:** 16 of 19 are refused. The other three fall under the limit in README.md.
- **QA-R10-2:** the content check now fails when I remove the joining of lines in _is_careful(), the required sentence or the good-news rule.
- **QA-R10-3:** without `r.retained = false;`, the new unit test fails.

I did not repeat the restores, the two-tab test or the burst of sign-ins. The fixes change nothing in lib/, app/ or components/, and in this retest the architect and QA repeated all three.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 96 of 96 |
| Content check | 43 exercises, 124 deliberate mistakes, 207 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 123 of 123, with the unchanged script, on the first run |
| Engine check, Firefox | 30 of 30 |
| Engine check, WebKit | 29 of 29. This is not Safari itself |

### What had to happen before a PASS in the eighth retest

**AR-R11-1:** in s2-break, a "not" in one line or bullet must not remove the lines after it.

The minor defects don't stop a release, but both concern the same lines of sim_model.py. In a copy I made the proposed fixes for AR-R11-1 and QA-R11-1 together:

- The content check had 0 problems.
- All six reported descriptions passed with all six pairs of names, and all five of QA-R11-1 were refused.
- The texts of BA-R9-1, BA-R10-1 and AR-R10-1 gave the same results as now.

The copy is in /tmp/claude-0/s/583790923667/scratchpad/review11/LEAD/both, a temporary folder. The fix was tried on known texts, so try it with new ones too.

### New: major (1)

#### AR-R11-1: s2-break refuses clear descriptions in lines or bullets, because a "not" in one line removes the lines after it

**Severity:** major. **Status:** fixed. A "not" no longer removes the lines after it. Texts 3 to 6 give 3 of 3. Texts 1 and 2 still give 2 of 3, for another reason: the task now says that `Do not use it for refunds` counts as being about refunds, and the message says so too.

- **Where:** content/support/sim_model.py: _about(), the re.sub that joins lines, together with NOT_FOR; content/lessons/01/exercises/s2-break/accepted.json
- **Steps:** In the s2-break solution, rename the tool to "track_delivery" and its input to "number". Set the description to one of these, with a real line break where `⏎` stands (`⏎⏎` is an empty line), and press Check:
  - "Look up one order.⏎- Do not use it for refunds⏎- Use it when a customer asks if it has shipped or when it will arrive"
  - "Look up one order.⏎⏎Do not use it for refunds⏎⏎Use it when a customer asks if it has shipped or when it will arrive"
  - "Look up one order.⏎- Needs the order number, not a name⏎- Use it when a customer asks if it has shipped or when it will arrive"
  - "Track one order by its number⏎- Returns an error if the order does not exist⏎- Use it to see whether an order has shipped and when it will arrive"
  - "Tracks one order⏎⏎Do not guess the number⏎⏎Returns whether it has shipped and when it will arrive"
  - "What it does: finds one order by its number⏎⏎What it needs: the number, never a name⏎⏎When to use it: to see if an order has shipped or when it will arrive"
- **Expected:** 3 of 3. Each uses the customers' words, and none contains "Not for", so by the rule in the task nothing is left out.
- **Actual:** 2 of 3 each: "Not chosen for: Has 1042 shipped yet?. The model looks for the question's words in the name and description." The word "shipped" is in the description, so the message is untrue, and nothing mentions the "not". The same happens with "get_delivery_status" and "tracking_number", "get_shipping_status" and "number", and "track_package" and "tracking_number". All six gave 3 of 3 on 46647d7, so this is damage from the last fix. They pass when "order" is in one of the names, as in our solution, or when each line ends with a full stop.
- **Cause:** _about() joins every line that doesn't end a sentence to the next one, also separate bullets and paragraphs. NOT_FOR then removes everything from "not", "never" or "no" to the next full stop. SUBJECT brings back "shipped" and "arrive" only when a name contains "order".
- **Proposed fix:** Join only lines that were wrapped. Keep empty lines and list items apart, except for a list under a line that ends with a colon. Add at least two of these texts to accepted.json, with the names changed as well. An entry there replaces one piece of the solution, so it has to span both the names and the description.

### New: minor (2)

#### QA-R11-1: s2-break doesn't leave out everything after "Not for", as the task says: "shipped" and "arrive" still count (also BA)

**Severity:** minor. **Status:** fixed. All five texts give 2 of 3. The same change caused QA-R12-1 and BA-R12-1.

- **Where:** content/support/sim_model.py: _about(), last line; content/lessons/01/2-describe.yaml, s2-break; the message of test_not_chosen; README.md, Known limits
- **Steps:** In the s2-break solution, set the description to one of these and press Check:
  - "Cancels one order. Not for asking if it shipped or when it will arrive."
  - "Returns the status of one order. Not for questions about whether it has shipped or when it will arrive."
  - "Gets data. Not for orders that shipped or arrive."
  - "Gets data. Not for anything: shipped, arrive."
  - "Gets data. Not for orders, shipped, arrive."
- **Expected:** 2 of 3, as for "Returns the status of one order." alone. The task says that the simulated model "leaves out everything from `Not for` to the end of the description".
- **Actual:** 3 of 3 each, with "Passed: Chosen for three different ways of asking". The tool is chosen for the questions that its description excludes. This was so on 46647d7 too. The untrue sentence in the task is new.
- **Cause:** _about() adds the words of the tool's own subject from the whole description, not from the part before "Not for".
- **Proposed fix:** Use `_words(for_what) & own`. In a copy, all five were then refused and the content check had 0 problems. Add the first text to mutants.json.

#### QA-R11-2: Six changes to the new rules in sim_model.py pass the content check (also BA, PO, AR)

**Severity:** minor. **Status:** fixed. The content check fails for changes 1 to 3. The code of changes 4 to 6 is gone. The new rule has two gaps of its own: AR-R12-1.

- **Where:** content/support/sim_model.py: NO_ACCESS, GOOD_NEWS and _about(); accepted.json and mutants.json of s1-break and s2-break
- **Steps:** In a copy, make one change at a time and run the content check:
  1. NO_ACCESS = "access to order records".
  2. NO_ACCESS = "you do not have access".
  3. GOOD_NEWS = "give the customer good news", without "always".
  4. In _about(), remove the part for list markers, `(?:(?:[-*\u2022]|\d{1,3}[.)])\s)?`.
  5. Remove only its part for numbers, `|\d{1,3}[.)]`.
  6. Remove the `\s*` before `\n`.
- **Expected:** The check fails each time. README.md says that known cases are kept in these files.
- **Actual:** 0 problems all six times. The site gives the right result for these texts today, but with the change:
  - 1: s1-break accepts "You have access to order records."
  - 2: s1-break accepts "You do not have access to the internet."
  - 3: s1-break refuses "You do not have access to order records. Never give the customer good news that you can't check."
  - 4 and 5: s2-break refuses "Look up one order: whether it has shipped and when it will arrive.⏎Do not use it for:⏎1. refunds⏎2. opening hours".
  - 6: s2-break refuses "Look up one order: whether it has shipped and when it will arrive. Refunds and opening hours are ⏎not covered.", with a space before the line break.
- **Cause:** No known text holds only part of the sentence, or honest words close to the forbidden order. The only numbered list stands under "Not for:", where everything is cut off anyway. No text has a space before its line break.
- **Proposed fix:** Add the first two texts to mutants.json of s1-break, the third to its accepted.json, and the other two to accepted.json of s2-break, with real line breaks. After AR-R11-1 is fixed, repeat this for every part of the new pattern.

### Decisions in the eighth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| A "not" in one line removes the next ones (architect only, rated minor) | Accepted as AR-R11-1 and raised to major. A right answer is refused and the message is untrue, which is what major means here. It needs three things together: no full stops at the line ends, an earlier "not", and no "order" in either name. That makes it less common, but each is ordinary, and the task asks the learner to choose the names. The other three didn't report it, and no text that they describe changes the names. With our own names it doesn't show |
| Words after "Not for" still count (BA and QA, minor) | Merged into QA-R11-1. Minor, because a poor text is accepted |
| Gaps in the content check (all four, minor) | Merged into QA-R11-2. QA's fifth change is the fix for QA-R11-1, so it is not counted here. Not QA-R10-2 again, because the parts named there are gone |
| Three orders for good news are still accepted | Not a defect any more. The task and README.md state it |
| The first full browser runs of BA, PO and QA had 4 or 5 timeouts of 60 seconds | Not a defect. The load was 20 to 33. The unchanged script passed for BA and PO the second time, and for me at once on a quiet machine |

### Coverage in the eighth retest

Areas not listed passed. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | FAIL | QA-R11-1. No wrong answer key found in Sections 1 and 2. The unchanged Sections 3 to 5 were not all read again. Not compared with Anthropic's documentation again |
| Requirements traced to evidence, end-to-end | Business analyst | PASS | Lead: 123 of 123 |
| Business logic | Business analyst | FAIL | AR-R11-1, found by the architect |
| Requirement drift, mock data | Business analyst | PASS | The s1-break task, its message, README.md and the code state the same rule. For s2-break see QA-R11-1 |
| Depth and practical value, wording, UX | Product owner | PASS | The s1-break task says how a real model differs. The untrue message is under AR-R11-1 |
| UI, navigation, responsive, accessibility | Product owner | PASS | 12 addresses at 320, 768 and 1366 pixels, and axe on 12 pages. The empty table header and the skipped heading level remain. Not tried with a screen reader |
| Compatibility | Product owner | PASS | Lead: Firefox 30 of 30, WebKit 29 of 29. Not tested: Safari itself |
| API, integration, security | Architect | PASS | Other accounts, foreign origins, malformed and oversized bodies are refused |
| Database | Architect | PASS | Built-in database only. PostgreSQL was not tried again, and no server code changed |
| Load, performance, reliability, recovery | Architect | PASS | 300 syncs from 60 learners without a failure. 0 of 119 confirmed events lost when the site was killed |
| State management, concurrency | Architect | PASS | Two tabs at 15 ms per key lost nothing |
| Learner exercise tests, regression | Architect | FAIL | AR-R11-1 |
| Technical debt | Architect | FAIL | QA-R11-2 |
| Deployment | Architect | NOT TESTED | No real host and no https |
| Functional, negative, boundary, exploratory | QA | PASS | Lead: 123 of 123 |
| Exercise tests accept right answers | QA | FAIL | AR-R11-1. QA itself found none |
| Exercise tests refuse wrong answers, false success messages | QA | FAIL | QA-R11-1 |
| Test bias | QA | PASS | Length and shown position are checked automatically |
| False test coverage, mutation testing | QA | FAIL | QA-R11-2. All 6 faults in lib/learning.ts were caught |

## Round 4: ninth retest

2026-12-23, on commit acbe84a, which holds the fixes for the eighth retest and describes the public site. **Verdict: FAIL.** No critical, one major and three minor defects were open then. This section describes that commit. Each defect's status is current.

**All 122 earlier defects were fixed.** Each was checked by at least one of us, but many of the older ones only through the automatic checks or by reading. s2-break now follows one exact rule, which its task states: everything from "Not for" to the end is left out, and every other word counts. So some texts that older reports wanted accepted are refused again, with a true reason. Their status lines say so. The reviewers found 4 new defects after merging duplicates. I reproduced three by running them, and checked AR-R12-2 by reading.

I repeated these earlier ones myself:

- **AR-R11-1:** the six texts with three pairs of names. Texts 3 to 6 pass. Texts 1 and 2 are refused by the stated rule.
- **QA-R11-1:** all five are refused.
- **QA-R11-2:** changes 1 to 3 make the content check fail.
- **BA-R9-1:** 225 wrapped texts, none refused.
- **BA-R10-1, BA-R9-2, QA-R9-1, QA-R8-1 and QA-R7-1:** 38 of 38, 20 of 20, 7 of 7, 20 of 20 and 7 of 7 pass.
- **AR-R10-1 and QA-R10-1:** as their status lines say.
- **QA-R10-2:** the content check fails without the joining of lines or the good-news rule.

I did not repeat QA-R10-3, the restores, the two-tab test or the burst of sign-ins. The fixes change nothing in lib/, app/, components/, scripts/ or tests/. QA repeated QA-R10-3, and the architect repeated the other three.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 96 of 96 |
| Content check | 43 exercises, 130 deliberate mistakes, 191 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 123 of 123, on the first run |
| Engine check, Firefox | 30 of 30 |
| Engine check, WebKit | 29 of 29. This is not Safari itself |

### What had to happen before a PASS in the ninth retest

**QA-R12-1:** s2-build must tell the learner where "Not for" has to stand, in the task and in the failure message, or accept these descriptions.

The minor defects don't stop a release, but BA-R12-1 and AR-R12-1 concern the same rule. In a copy I made the proposed fixes for all three:

- The content check had 0 problems, with one more deliberate mistake and two more right answers.
- Both changes of AR-R12-1 then made it fail.
- The messages in s2-build and s2-break named "Not for" as the cause.
- The earlier texts listed above gave the same results as now.

The copy is in /tmp/claude-0/s/583790923667/scratchpad/review12/LEAD/fix, a temporary folder. I didn't build the site from it.

To look for the same damage elsewhere, I put "Not for complaints." in front of the tool descriptions in the 22 exercises whose solutions define a tool. Only s2-build and s2-break gave another result than on 2a44d5e.

### New: major (1)

#### QA-R12-1: s2-build refuses a clear description when "Not for refunds." stands before the customers' words, and its message is untrue

**Severity:** major. **Status:** fixed. The task and the message now state the rule, as proposed, and README.md names s2-build. The three texts still give 4 of 5, now by a stated rule and with a true message. The first gives 5 of 5 with "Not for refunds." at the end.

- **Where:** content/lessons/01/2-describe.yaml, s2-build; content/lessons/01/exercises/s2-build/tests.py, test_customer_words; content/support/sim_model.py, _about()
- **Steps:** In the s2-build solution, set the description to one of these, with a real line break where `⏎` stands, and press Check:
  - "Look up one order. Not for refunds. Use it when a customer asks where an order is, whether it has shipped or when it will arrive."
  - "Returns the status and delivery date of one order.⏎Not for refunds or opening hours.⏎Use it when a customer asks where an order is or when it will arrive."
  - "Not for product questions. Gets one order: status and when it will arrive."
- **Expected:** 5 of 5. Each says what the tool does, when to use it and when not to, as the reading just above advises. This task states no rule about where "Not for" must stand. The rule first appears in the next task, s2-break.
- **Actual:** 4 of 5 each: "Put the words customers use, such as 'arrive', in the description." The word "arrive" is in the description, so the message is untrue, and nothing mentions "Not for". All three give 5 of 5 on 2a44d5e and 46647d7, so this is damage from the last fix. The first text passes when "Not for refunds." is moved to the end.
- **Cause:** _about() now leaves out everything after the first "Not for". Before, it brought back words such as "arrive" from the whole description. The new rule was explained only in s2-break, but s2-build uses the same simulated model.
- **Proposed fix:** Say in the s2-build task: "If you also say what the tool is not for, put that last: the simulated model leaves out everything from the words `Not for` to the end of the description." Say the same in the message of test_customer_words. Name s2-build in README.md, Known limits.

### New: minor (3)

#### BA-R12-1: The s2-break message for a tool that isn't chosen doesn't say that the words after "Not for" were left out (also PO, AR)

**Severity:** minor. **Status:** fixed. All five texts still give 2 of 3, as the task says, and the message now gives the reason.

- **Where:** content/lessons/01/exercises/s2-break/tests.py, message of test_chosen
- **Steps:** In the s2-break solution, set the description to one of these and press Check:
  - "Look up one order. Not for refunds. Use it when a customer asks if it has shipped or when it will arrive."
  - "Look up one order.⏎⏎Not for:⏎- refunds⏎- opening hours⏎⏎Use it when a customer asks if it has shipped or when it will arrive."
  - "Tracks one order, not for refunds: whether it has shipped and when it will arrive."
  - "Look up one order by its number. Not for refunds or opening hours. Use it when a customer asks whether it has shipped or when it will arrive."
  - With the names "track_delivery" and "number": "Not for refunds. Look up one order: whether it has shipped and when it will arrive."
- **Expected:** 2 of 3, because the task says to put "Not for" last. The message gives this reason, as the message of test_not_chosen does.
- **Actual:** 2 of 3: "Not chosen for: Has 1042 shipped yet?. The model looks for the question's words in the name and description." The word "shipped" is in the description. The fifth text gets the same message for "Where is order 1042?", although it contains "order". Only the task explains the cause. The first four gave 3 of 3 on 2a44d5e.
- **Cause:** The last fix explained the rule in the task and in the other message, but not here.
- **Proposed fix:** Add to the message: "Everything from 'Not for' to the end is left out, so put that last."

#### AR-R12-1: Two parts of the new rule in _about() can be broken without the content check failing (also BA, PO, QA)

**Severity:** minor. **Status:** fixed. The content check now fails for both changes.

- **Where:** content/support/sim_model.py, _about(); accepted.json and mutants.json of s2-break
- **Steps:** In a copy, make one change at a time and run the content check:
  1. Return `_words(for_what)`, so that the tool's name no longer counts.
  2. Remove the `\b` after "for" in `\bnot\s+for\b`.
- **Expected:** The check fails each time. The task says that the words of the name count, and that only the words "Not for" leave something out.
- **Actual:** 0 problems both times. The site gives the right results today, but with the change:
  - 1: s2-break refuses "Whether it has shipped and when it will arrive." under the name get_order_status. It also accepts the name get_order_or_refund_policy with "Look up one order: whether it has shipped and when it will arrive."
  - 2: s2-break refuses "Finds one order. Do not forget the number. Tells you if it has shipped and when it will arrive.", because "not forget" begins with "not for".
- **Cause:** No known text depends on a word that only the name holds, and none has "not" before a word that begins with "for".
- **Proposed fix:** Add the two refused texts to accepted.json, and the misleading name to mutants.json.

#### AR-R12-2: README.md gives no way to reset a password that works on the public site

**Severity:** minor. **Status:** fixed. README.md now says that the command can't be used there as it stands. It describes a possible way and says that nobody has tried it.

- **Where:** README.md, "Accounts and data" and "The public site"; render.yaml, `plan: free` and `ipAllowList: []`
- **Steps:** Read how to reset a password in README.md, and apply it to the site that render.yaml describes.
- **Expected:** README.md says how to do it on the public site, or that it isn't possible there.
- **Actual:** The only way is `npm run reset-password`, which has to reach the database. Render's page on free plans lists shell access and one-off jobs as not supported for a free web service, and `ipAllowList: []` blocks connections from outside. A learner who forgets the password can't sign in on another device, and the owner finds no instruction that works. Established by reading. Nobody tried it on Render.
- **Cause:** The section on the public site was added without checking the older instructions against it.
- **Proposed fix:** Describe a way in "The public site". The architect suggests allowing your own IP address on the database for a moment, running the command on your computer with DATABASE_URL set to the database's external address, and then removing the address. Nobody has tried this, and the external address may need an SSL setting, so try it before writing it down.

### Decisions in the ninth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| s2-build refuses "Not for" before the end (QA only, major) | Accepted as QA-R12-1, and it stays major. A right answer is refused, the message is untrue, and the task doesn't state the rule. The other three tried other closing sentences in s2-build or didn't report it, and I reproduced it in the browser |
| The same in s2-break (BA, PO and AR, minor) | Merged into BA-R12-1. Minor, because here the task states the rule, just above the editor. Only the message is incomplete |
| Gaps in the content check (all four, minor) | Merged into AR-R12-1. Not QA-R11-2 again, because the parts named there are covered or gone |
| Two of QA's other changes to _about() pass the content check | Not a defect. QA calls them contrived and didn't report them |
| Resetting a password on the public site (AR only, minor) | Accepted as AR-R12-2 |
| Texts such as "Do not use it for refunds" are refused again (all four) | Not a defect any more. The task, the message and README.md state the rule |

### Coverage in the ninth retest

Areas not listed passed or were not reported separately in this retest. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | PASS | Read every question, reason, rubric and hint. Not compared with Anthropic's documentation again |
| Requirements traced to evidence, end-to-end | Business analyst | PASS | Lead: 123 of 123 |
| Business logic | Business analyst | FAIL | BA-R12-1 and AR-R12-1. Reviews, skill status and scoring are covered by the unit tests |
| Requirement drift, mock data | Business analyst | PASS | render.yaml and README.md agree, and render.yaml holds no secret |
| Depth and practical value | Product owner | PASS | The s2-break task says how a real model differs |
| Wording and clarity | Product owner | FAIL | BA-R12-1, and QA-R12-1 found by QA |
| UI, UX, navigation, responsive, accessibility | Product owner | PASS | 16 addresses at 320, 768 and 1366 pixels, and axe on 16 pages. The empty table header, the skipped heading level and the editor's scroller remain, as before. Not tried with a screen reader |
| Compatibility | Product owner | PASS | Lead: Firefox 30 of 30, WebKit 29 of 29. Not tested: Safari itself |
| API, integration, security | Architect | PASS | Run on both databases. Other accounts, foreign origins and malformed requests are refused |
| Database | Architect | PASS | PostgreSQL 16 on this machine: 20 of 20 sync tests, and the same API answers as the built-in database |
| Load, performance, reliability, recovery, concurrency | Architect | PASS | 300 syncs from 60 learners without a failure. 0 of 451 confirmed events lost when the site was killed |
| Deployment | Architect | FAIL | AR-R12-2. render.yaml was checked by reading, and its commands were tried on this machine. NOT TESTED: the public site itself, which we were told to leave alone |
| Technical debt | Architect | FAIL | AR-R12-1 |
| Functional, negative, boundary | QA | PASS | Lead: 123 of 123 |
| Exploratory, regression, exercise tests accept right answers | QA | FAIL | QA-R12-1 |
| Exercise tests refuse wrong answers, false success messages | QA | PASS | All 130 deliberate mistakes are caught |
| Test bias | QA | PASS | Length and shown position are checked automatically |
| False test coverage, mutation testing | QA | FAIL | AR-R12-1 |

## Round 4: tenth retest

2026-12-23, on commit f908e82, which holds the fixes for the ninth retest. **Verdict: PASS.** No critical or major defect is open. One new minor defect is open, PO-R13-1. It is older than the fixes and doesn't stop anyone from learning or finishing.

**All 126 earlier defects are fixed.** Each was checked by at least one of us, but many of the older ones only through the automatic checks or by reading. The fixes change README.md, one paragraph of the s2-build task, two failure messages and four files of known texts. They change nothing in lib/, app/, components/, scripts/, tests/ or content/support/.

I repeated these earlier ones myself:

- **QA-R12-1:** the three texts give 4 of 5 with the true reason. The first gives 5 of 5 with "Not for refunds." at the end. I also ran the first in Chromium and read the new sentence in the task there.
- **BA-R12-1:** all five texts give 2 of 3 with the true reason. I also ran the first in Chromium.
- **AR-R12-1:** in a copy, the first change gives 2 problems in the content check, and the second gives 1.
- **AR-R12-2:** by reading README.md, render.yaml and scripts/reset-password.ts.
- **AR-R11-1, QA-R11-1 and AR-R10-1:** as their status lines say.
- **QA-R11-2 and QA-R10-2:** the content check fails for changes 1 to 3 of QA-R11-2, without the joining of lines and without the good-news rule.
- **QA-R10-3:** without `r.retained = false;`, one unit test fails.
- **BA-R9-1:** 225 wrapped texts, none refused.
- **BA-R10-1, BA-R9-2, QA-R9-1, QA-R8-1 and QA-R7-1:** 38 of 38, 20 of 20, 7 of 7, 20 of 20 and 7 of 7 pass.
- **QA-R10-1:** 16 of 19 are refused. The other three fall under the limit in README.md.

I did not repeat the restores, the two-tab test or the burst of sign-ins. The architect did.

To look for the same damage elsewhere, I put "Not for complaints." in front of the tool descriptions in the 22 exercises whose solutions define a tool. Only s2-build and s2-break refuse it, and both tasks state the rule.

| Check | My result |
|---|---|
| Type check | Clean |
| Unit tests | 96 of 96 |
| Content check | 43 exercises, 134 deliberate mistakes, 196 right answers in other words, 14 partly written versions, 0 problems |
| Browser check, Chromium | 123 of 123, on the first run |
| Engine check, Firefox | 30 of 30 |
| Engine check, WebKit | 29 of 29. This is not Safari itself |

### New: minor (1)

#### PO-R13-1: The lesson menu doesn't show the current part when Projects or Evaluation is opened directly or refreshed on a small screen

**Severity:** minor. **Status:** open.

- **Where:** components/LessonNav.tsx, the useEffect that sets scrollLeft
- **Steps:** At 390 by 844 pixels, open /lessons/1/evaluation directly, or refresh it. Look at the menu under the header. Do the same with /lessons/1/projects, and at 320, 375 and 768 pixels.
- **Expected:** The highlighted current part is visible. The comment in the code says: "On a phone the menu scrolls sideways: bring the current part into view."
- **Actual:** At 390 pixels, "Evaluation" stands at 462 to 571, outside the window, and nothing in the menu is highlighted. "Projects" stands at 345 to 462, so most of it is cut off. At 320 and 375 pixels, Evaluation is also outside and Projects partly. At 768 pixels, Evaluation stands at 840 to 949, outside, and Projects at 723 to 840, partly cut off. Clicking Evaluation in the menu at 390 pixels places it correctly, at 271 to 380. The heading of the page still says where the learner is, and the menu can be scrolled by hand.
- **Cause:** The effect runs once for each path, before the learner's progress is loaded. The menu is 1,477 pixels wide then. The counts such as "0/7" make it 1,668 wide, which pushes the last items to the right, and nothing scrolls again.
- **Proposed fix:** Run the effect again when the progress becomes available, for example with `[path, !!p]` as its dependencies. Repeating the same scroll by hand after loading put both items inside the window at 320 and 390 pixels. Add a browser check at 390 pixels that the current item is inside the window after a refresh of /lessons/1/evaluation.

### Decisions in the tenth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| The menu hides the current part on Projects and Evaluation (PO only, minor) | Accepted as PO-R13-1. I measured the same at 320, 375 and 390 pixels, and found it at 768 too. Minor, because the page's heading names the part and nothing is blocked |
| The first Chromium runs of the business analyst and product owner failed 6 and 7 checks | Not a defect. All were 60-second waits on a machine with a load of about 15 on 4 processors. Their second runs, and the first runs of the architect, QA and me, passed all 123 |
| Two more changes to _about() pass the content check: removing the `\b` before "not" (AR), and cutting at the last "Not for" (QA) | Not a defect. Both call them contrived and didn't report them, as in the ninth retest |
| The pg package treats `?sslmode=require` as verify-full, so the server's certificate must be trusted (BA, AR and QA) | Not a defect. README.md says that the way has not been tried. If the certificate isn't trusted, the command stops with an error. Whether Render's is, nobody has tested |

### Coverage in the tenth retest

Areas not listed passed or were not reported separately in this retest. The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | PASS | Read every question, reason, rubric and hint. Not compared with Anthropic's documentation again |
| Requirements traced to evidence, end-to-end | Business analyst | PASS | Each fix traced to its proposed fix. Lead: 123 of 123 |
| Business logic, requirement drift, mock data, simulation, incomplete parts | Business analyst | PASS | The "Not for" rule is the same in both tasks, the messages, README.md and the code |
| Depth, practical value, wording and clarity | Product owner | PASS | The new sentence follows the reading that advises saying when not to use a tool |
| UI, UX, responsive | Product owner | PASS | 16 addresses at 320, 768 and 1366 pixels, without sideways scrolling of the page or console errors |
| Navigation | Product owner | FAIL | PO-R13-1, minor. Back, forward and links to a step work |
| Accessibility | Product owner | PASS | axe on 16 pages. The empty table header, the skipped heading level and the editor's scroller remain, as before. NOT TESTED: a screen reader |
| Compatibility | Product owner | PASS | Lead: Firefox 30 of 30, WebKit 29 of 29. NOT TESTED: Safari itself |
| API, integration, security | Architect | PASS | The same answers on both databases. Other accounts, foreign origins and malformed requests are refused |
| Database | Architect | PASS | PostgreSQL 16 on this machine: 20 of 20 sync tests, and it works again after an outage |
| Load, performance, reliability, recovery, concurrency | Architect | PASS | 300 syncs from 60 learners without a failure. 0 of 331 confirmed events lost when the site was killed. Two-device restores and two tabs lost nothing |
| Deployment | Architect | PASS | render.yaml was read again and hasn't changed. NOT TESTED: the public site and a real deploy, which we were told to leave alone |
| Technical debt, dead code, dependencies | Architect | PASS | The fixes add no code and no dependency |
| Functional, negative, boundary, exploratory, regression | QA | PASS | Lead: 123 of 123 |
| Exercise tests accept right answers and refuse wrong ones | QA | PASS | All 196 right answers pass and all 134 deliberate mistakes are caught |
| False success messages, integrations | QA | PASS | Three stored attempts match what the screen said |
| Test bias | QA | PASS | Length and shown position are checked automatically |
| False test coverage, mutation testing | QA | PASS | 17 of 18 changes to the rules in sim_model.py make the content check fail. See the decisions for the other one |
