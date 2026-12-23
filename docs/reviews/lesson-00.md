# Foundation lesson review

**Verdict: PASS.** 2026-12-23, after the sixth retest in round 4, on commit 2f9271c. Open now: 0 critical, 0 major and 6 minor defects, listed under [Round 4: sixth retest](#round-4-sixth-retest). All 89 earlier defects are fixed. Not tested: Safari itself, a screen reader, and the public site on Render.

## Summary of the audit (rounds 1 to 3)

This describes commit e43937f. The verdict then was FAIL.

- **48 defects** from 65 findings, after merging duplicates.
- **Critical:** starting the foundation evaluation deletes a Lesson 1 evaluation that is running (QA-1).
- **Main pattern:** the exercise tests. Three refuse right answers, one of them in the evaluation. Others pass code that breaks a stated rule, also in the independent project.
- **Also serious:** Project A breaks the lesson's own rule about test data, Today drops Lesson 1 after one foundation answer, and two tasks recommend help that isn't there yet.
- **What works:** the explanations are deep and the steps small. The business analyst found no wrong answer key, though one question has a second right option (QA-R3-4). All 87 solutions pass and all 87 starters fail. Lesson 1's content is unchanged, and in QA's browser run all 61 of its steps could be completed.

I reproduced all the findings in this report on my own copy: in Chromium on port 4105, with the project's own test harness in Python, or by reading the exact text. I also ran the unit tests, the content check and the main path in Firefox.

**Not tested:** Safari itself, a screen reader, dark mode, a real PostgreSQL server in this review, and the public site on Render. No real beginner has tried the lesson.

## Defects

"Also" names the findings that were merged. These 48 come from the audit, and each status is current. Defects found later are under [Round 4: first retest](#round-4-first-retest), [Round 4: second retest](#round-4-second-retest), [Round 4: third retest](#round-4-third-retest), [Round 4: fourth retest](#round-4-fourth-retest), [Round 4: fifth retest](#round-4-fifth-retest) and [Round 4: sixth retest](#round-4-sixth-retest).

### Critical (1)

#### QA-1: Starting the foundation evaluation deletes a Lesson 1 evaluation that is running

**Severity:** critical. **Status:** fixed.

- **Where:** components/Evaluation.tsx, start() and the single exam slot
- **Steps:** Start the evaluation of Lesson 1 and write an explanation. Open /lessons/0/evaluation and press Start. Go back to /lessons/1/evaluation.
- **Expected:** The page promises that the work is submitted when time runs out. The first attempt survives, or the learner is stopped or warned.
- **Actual:** No dialog. Lesson 1 shows "Before you start" again, the answer is no longer in the browser's storage, and no result is recorded.
- **Cause:** There is one exam slot for the whole site, and start() clears every draft that begins with "exam:".
- **Proposed fix:** Keep one exam for each lesson and clear only that lesson's drafts. Or refuse to start while another evaluation is open, with a link to it. Add a browser check.

### Major (10)

#### BA-1: One answer in the foundation lesson takes Lesson 1 off Today (also PO-2, AR-1, QA-12)

**Severity:** major. **Status:** fixed.

- **Where:** lib/status.ts, currentLesson
- **Steps:** Answer the first prediction in Lesson 1, then the first one in the foundation lesson, then one more in Lesson 1. Open Today after each.
- **Expected:** Today carries on with the lesson that was worked on last. PLAN section 5 puts unfinished work first, and the foundation is optional.
- **Actual:** After the foundation answer, Today shows only "Learning from examples", Foundation. More Lesson 1 work doesn't change that.
- **Cause:** It returns the first started lesson in number order.
- **Proposed fix:** Among started, unfinished lessons, choose the one with the most recent step (highest order). Add unit tests.

#### PO-1: Two tasks recommend a partly written version that isn't there

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/1-learning.yaml (s1-build), 5-meaning.yaml (s5-attend); components/CodeStep.tsx
- **Steps:** Open either task and look for the partly written version. Press Check twice on code that fails.
- **Expected:** The version can be opened where the text recommends it.
- **Actual:** The buttons are only Hint, Run, Check and Reset. The version appears after the second failed check, and is then recorded as "completed with help".
- **Cause:** The text assumes that the version is always offered. The two-check rule in README is accepted, but the text contradicts it.
- **Proposed fix:** Change both sentences: it is offered after two checks that don't pass, and counts as help. Or offer it from the start on these two tasks, and say how it is recorded.

#### PO-R3-1: Project A tests its model on replies that it learned from (also QA-R3-1)

**Severity:** major. **Status:** fixed.

- **Where:** content/support/replies.py (NEWER); exercises/project-a/tests.py, test_score; projects.yaml, projects-1
- **Steps:** Compare NEWER with SENT. Train on SENT and score each newer reply.
- **Expected:** The brief says "replies that it hasn't learned from". Section 1 and debug ticket 1 teach the same rule.
- **Actual:** "Thank you for your order." and "We are sorry for the delay." are in both lists and score 100%. The two new replies together score 56%, and the learner is told "about 80%". Nobody mentions the leak.
- **Cause:** NEWER was never compared with SENT. test_score then demands more than 0.7.
- **Proposed fix:** Replace the two repeats with new replies. Update the 0.7 limit and "about 80%". Make check:content compare the practice and test lists in content/support.

#### QA-2: Evaluation B refuses a correct repair of the drinks machine

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/exercises/eval-b-debug/tests.py, test_sum
- **Steps:** In the starter, add `r = r * sum(options.values())` at the top of pick. Run the tests.
- **Expected:** It passes. The task asks only that tea comes up twice as often as coffee.
- **Actual:** 4 of 5. "What is kept adds up to 1" fails, although the drinks come out right.
- **Cause:** test_sum checks how keep_top works inside, which the task never states.
- **Proposed fix:** Remove test_sum, or state the rule in the task. Add this repair to accepted.json.

#### QA-3: Project A refuses a reply that keeps the typed capital

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/exercises/project-a/tests.py, test_write_zero
- **Steps:** Write `write` with the loop from s3-check: start with the typed text and add words.
- **Expected:** It passes. "Continue typed" doesn't say that capitals are removed.
- **Actual:** 11 of 12. The message is only "Got: {'Your order is on its way .'}".
- **Cause:** The test compares with the exact small-letter text of our solution.
- **Proposed fix:** Compare without regard to capitals, and show the expected text. Add this version to accepted.json.

#### QA-4: s6-break passes code that destroys the caller's chat

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s6-break/tests.py and mutants.json
- **Steps:** In the solution use `kept = messages`, and save the newest message first for the empty check.
- **Expected:** It fails. The task says "Don't change the list that you are given."
- **Actual:** 6 of 6 pass.
- **Cause:** Only test_short looks at the original list, and nothing is trimmed there. The listed mistake is caught by accident.
- **Proposed fix:** In test_newest, check that the chat still has its 5 messages. Add this version to mutants.json.

#### QA-5: s5-break accepts the sum of the numbers in place of the length

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s5-break/tests.py
- **Steps:** Divide by `sum(a) * sum(b)`.
- **Expected:** It fails. The missing length is the point of the exercise.
- **Actual:** 5 of 5 pass. For the question [1, 0.9] this ranks [1, 0] above [1, 1], which is wrong.
- **Cause:** No test has data where the two give a different order.
- **Proposed fix:** Test search([1, 0.9], {"one topic": [1, 0], "both topics": [1, 1]}), with "both topics" first. Add the mistake to mutants.json.

#### QA-6: s2-check accepts code that leaves out a word in the middle

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s2-check/tests.py
- **Steps:** Add each word that still fits, without stopping at the first that doesn't.
- **Expected:** It fails. The task asks for whole words "from the start of the text".
- **Actual:** 5 of 5 pass. "I am extraordinarily tired" with a limit of 10 becomes "I am tired".
- **Cause:** In every test, the words after the first misfit don't fit either.
- **Proposed fix:** Add that sentence as a test, and the mistake to mutants.json.

#### QA-7: Projects B and C pass without the minimum of 0.6

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/exercises/project-b/tests.py and project-c/tests.py
- **Steps:** Change the default to `minimum=0` or 0.5, refuse a confidence equal to the minimum, or let reasons() list words that every label uses.
- **Expected:** Each fails. Requirements 2, 5 and 6 state these rules, and Project B counts as proof of building alone.
- **Actual:** All four pass 11 of 11 in both projects. With 0, the model never hands over to a person.
- **Cause:** test_unsure always passes 0.7. No test uses the default below 0.6, the exact minimum or a shared word in reasons().
- **Proposed fix:** Add these cases to both projects, and the mistakes to mutants.json.

#### QA-10: s4-build refuses the right shares when their order differs

**Severity:** major. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s4-build/tests.py, _is
- **Steps:** Return the right shares sorted by share.
- **Expected:** It passes. The task never mentions an order.
- **Actual:** 2 of 5. The message says "Return a dictionary with the same words", and the words are the same.
- **Cause:** _is compares list(got) with list(SOUP).
- **Proposed fix:** Look up each share by its word, as s4-break does. Add this version to accepted.json.

### Minor (37)

#### BA-2: The first demo ends with a larger miss than the learner's own best number (also PO-3, QA-11)

**Severity:** major, raised from minor in round 4. **Status:** fixed. For the last part, see [Open from the audit](#open-from-the-audit).

- **Where:** content/lessons/00/1-learning.yaml, first "try" step; components/Demos.tsx, Learning
- **Steps:** Move the slider to 4.0. Then start again and take 20 small training steps.
- **Expected:** The program does at least as well, or the text says why not.
- **Actual:** The slider reaches 0.5. Training passes 0.5 at 4.02, then settles at 4.13 with 0.6. Nothing explains it.
- **Cause:** Training makes the squared miss small. The demo shows the plain average miss.
- **Proposed fix:** Explain it where it shows: training gives large misses more weight, so it settles a little beside the smallest average. Or choose trips where both agree.

#### BA-3: Failing "Explain" in version B leads to the wrong skill

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/evaluation.yaml, practise
- **Steps:** Look at a version B result with 0% for Explain.
- **Expected:** Practice about how a model writes (Section 3), which both questions are about.
- **Actual:** "Practise 'How a chat remembers'", with a link to extra-context.
- **Cause:** One practise map serves both versions, and `explain: context` fits only version A.
- **Proposed fix:** Allow a map for each version, with `explain: prediction` for B.

#### BA-4: The practice after version A gives away the bug in version B

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/extra.yaml, read-sampling-2; evaluation.yaml, eval-b-debug
- **Steps:** Fail Diagnose in version A and follow "Show me". Compare the question there with version B.
- **Expected:** The second version is unseen.
- **Actual:** The page uses the same shares, 0.4 and 0.2, and gives the same cause and repair.
- **Cause:** The two use one example.
- **Proposed fix:** Give read-sampling-2 a different fault. Changing the numbers alone isn't enough.

#### BA-5: The lesson promises less maths than it uses (also PO-6, AR-7, QA-17)

**Severity:** minor. **Status:** fixed.

- **Where:** app/lessons/[lesson]/page.tsx; content/lessons/00/practice.yaml, p-surprise; docs/PLAN.md
- **Steps:** Read the first line of /lessons/0. Then look at s4-build, s5-build and p-surprise.
- **Expected:** A true promise, and an explanation of anything beyond it.
- **Actual:** "No maths beyond multiplying and averages". Required tasks use powers of e, square roots and math.log2. The logarithm is never explained.
- **Cause:** The sentence was not compared with the plan or the tasks.
- **Proposed fix:** Say "averages and square roots; anything else is explained when you need it", in the plan too. Explain log2 in p-surprise: how many times you halve 1 to reach the share.

#### BA-6: "Ten draws won't give you exactly 6, 3 and 1" is false

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/extra.yaml, "The bag of marbles"
- **Steps:** Work out the chance.
- **Expected:** A true statement.
- **Actual:** The chance is 10.6%, about one time in nine.
- **Cause:** "Often don't" was written as "won't".
- **Proposed fix:** Write "Ten draws often don't give you exactly 6, 3 and 1."

#### BA-7: The token counts in Section 6 are invented, and the text doesn't say so

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/6-assistant.yaml, demo and table; lib/demos.ts, CHAT
- **Steps:** Apply "about four characters for each token" to the six messages.
- **Expected:** Counts that fit the rule, or a note.
- **Actual:** The messages have 160 characters, about 40 tokens. The text says 80.
- **Cause:** Round numbers were chosen for easy sums.
- **Proposed fix:** Add at the demo and the table: "The counts are round numbers, to keep the sums easy."

#### BA-8: "Length" means two things in Section 5 (also AR-6)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/5-meaning.yaml, "Questions, labels and contents"
- **Steps:** Compare it with "How close are two meanings?".
- **Expected:** Attention divides by the square root of how many numbers are in the list.
- **Actual:** "The square root of the list's length", after length was defined as the square root of a list's dot product with itself. With that meaning the formula is wrong.
- **Cause:** One word for two quantities.
- **Proposed fix:** Write "the square root of how many numbers are in the list".

#### BA-9: Negative similarity is never mentioned

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/5-meaning.yaml, "How close are two meanings?"
- **Steps:** Work out the similarity of [1, 0] and [-1, 0].
- **Expected:** The text says that values below 0 are possible.
- **Actual:** It gives only 1 and 0. The result is -1.
- **Cause:** The lesson's lists hold no negative numbers, and it doesn't say so.
- **Proposed fix:** Add: "Our lists have no negative numbers. Real ones do, so a similarity can also be below 0, down to -1."

#### BA-10: The attention demo uses numbers for "paid" that the table leaves out

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/5-meaning.yaml, table in "Attention is looking around"
- **Steps:** Choose "she paid money into the bank" and check it against the table.
- **Expected:** Every word's numbers are in the table.
- **Actual:** "paid" gets 20%, and has no row. Its [2, 0] appears first in the next task.
- **Cause:** The table was written for the river sentence.
- **Proposed fix:** Add the row "paid | 2 | 0", and "into" to the row of zeros.

#### BA-R3-1: Lesson 1 rejects the message format from Section 6, and neither lesson says that APIs differ

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/6-assistant.yaml, "A chat is one long text"; content/lessons/01/1-cannot-know.yaml, first request
- **Steps:** Send Lesson 1's model a list that begins with a `system` message, as built in s6-check.
- **Expected:** One of the lessons explains the difference.
- **Actual:** "BadRequest messages: the first message must have role 'user'". The separate `system` field works.
- **Cause:** The two lessons follow two kinds of API and were never compared.
- **Proposed fix:** In Section 6 add: "Some APIs take the instructions as a first message, as here. Others, such as the one in Lesson 1, have a separate field." Add one line at Lesson 1's first request.

#### BA-R3-2: The 30-token example keeps an answer without its question

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/6-assistant.yaml, "What fits in 30 tokens?"
- **Steps:** See which two messages are kept, then read the last paragraph.
- **Expected:** The example follows its reason, or admits the gap.
- **Actual:** The soup reply is kept without "Suggest a soup." The next paragraph warns against "answers without their questions".
- **Cause:** The reason covers a gap in the middle, but not one at the start.
- **Proposed fix:** Add: "Our two messages still begin with an answer whose question is gone. You will repair that in Break it."

#### BA-R3-3: The attention text and two questions ignore that a writing model sees only earlier tokens (also PO-R3-5, AR-R3-3)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/5-meaning.yaml, transformer table and s5-q2; extra.yaml, again-meaning-2
- **Steps:** Read the table row "Every token looks around at once", answer both questions, then open "Questions, labels and contents".
- **Expected:** The required text and the questions agree with the optional text.
- **Actual:** In again-meaning-2, "mouse" must listen to "ran", which comes later. The reason in s5-q2 leans on "too big", also later. The limit is stated only in the optional part.
- **Cause:** The questions suit a model that reads both ways.
- **Proposed fix:** Put the limit in the table. Move the clue in front in both sentences, such as "the cat chased the mouse".

#### BA-R3-4: Passing the foundation lesson leads nowhere (also PO-R3-2, QA-R3-2)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx; components/Overview.tsx
- **Steps:** Finish and pass the foundation lesson. Open its evaluation page and its overview.
- **Expected:** A button to Lesson 1.
- **Actual:** The evaluation page has no links and offers only the other version. The overview's main button is "Go to the evaluation". Only Today, Progress or the home page lead on.
- **Cause:** Both were built when there was one lesson.
- **Proposed fix:** After a pass, make "Go on to Lesson 1" the main button on both pages, when a next lesson exists.

#### BA-R3-5: "Why does one capital letter change so much?" is never answered (also AR-R3-4)

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/2-tokens.yaml, "Watch text fall into pieces"
- **Steps:** Change strawberry to Strawberry, then look for the reason.
- **Expected:** The next text gives it.
- **Actual:** The demo goes from 2 tokens to 6. The only mention of capitals is the question.
- **Cause:** "Try" steps have no answer, and the next step doesn't pick it up.
- **Proposed fix:** Begin "Where do the pieces come from?" with: "To a tokenizer, `S` and `s` are different characters. Our list has `straw` but no `Straw`, so that part falls apart."

#### PO-4: The token demo contradicts the table above it (also AR-8, QA-16)

**Severity:** minor. **Status:** fixed.

- **Where:** lib/demos.ts, PIECES; content/lessons/00/2-tokens.yaml
- **Steps:** Type "the order", then "the unbelievable order".
- **Expected:** "the" and " order", 2 tokens, as in the table.
- **Actual:** t, h, e and " order", 4 tokens.
- **Cause:** PIECES has " the" but not "the".
- **Proposed fix:** Add "the". Show PIECES.length in the note instead of 34. Test the three table rows in tests/demos.test.ts.

#### PO-5: Small tables are cut off on phones, and one also at 1280 pixels

**Severity:** minor. **Status:** fixed.

- **Where:** app/globals.css, table min-width; components/Demos.tsx, Attention; p-surprise
- **Steps:** Open the attention demo and p-surprise at 360 and 390 pixels, and p-surprise at 1280.
- **Expected:** All columns of a small table are visible.
- **Actual:** On phones only the first column shows. At 1280 the box ends at x=666 and "Surprise" runs from 658 to 719.
- **Cause:** Every table is at least 30rem wide.
- **Proposed fix:** Set min-width: 0 for tables in .demo and .brief.

#### PO-7: Usual terms are missing: probability, training data, test data, prompt

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/1-learning.yaml, 3-next-word.yaml, 6-assistant.yaml
- **Steps:** Search the lesson for these words.
- **Expected:** Each is given once beside the plain word, as with overfitting and softmax.
- **Actual:** "Probability" and "prompt" never occur. "Training data" and "test data" appear only in passing, and Lesson 1's reviews use "training data" as known.
- **Cause:** Plain words replaced the terms without a link.
- **Proposed fix:** Add them at first use: share (probability), practice data (training data), held-back data (test data), and prompt in Section 6.

#### PO-8: The Project A reflection asks for a baseline that nobody has taught

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/projects.yaml, projects-1; debug.yaml, debug-6
- **Steps:** Search the sections and the practice set for "baseline".
- **Expected:** The idea is taught before it is marked.
- **Actual:** No hits. The first explanation is in Project B, which comes later.
- **Cause:** Section 1 doesn't say what to compare a score with.
- **Proposed fix:** Add two sentences to "Learning or remembering?", such as always saying the average time.

#### PO-9: The name model in the evaluation can't make "Minara"

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/evaluation.yaml, version A, first explanation
- **Steps:** Train the solution on Mira, Mina, Nora and Rina, and read what follows "a".
- **Expected:** A name that the model can make.
- **Actual:** "a" is followed only by the end, so "Minara" is impossible.
- **Cause:** The example wasn't checked against the names.
- **Proposed fix:** Use "Minora".

#### PO-10: With big steps, the guess line leaves the chart

**Severity:** minor. **Status:** fixed.

- **Where:** components/Demos.tsx, Learning
- **Steps:** Choose Big steps and take six.
- **Expected:** The line is visible, or a note says where it is.
- **Actual:** At -7.82 no line shows, and the dashed lines stop at 0. The caption still says "The line is the guess".
- **Cause:** The chart is cut at 0 minutes.
- **Proposed fix:** Say in a note that the line is now below the chart, or extend the axis.

#### PO-R3-3: Practice, debug lab, projects and evaluation don't say which lesson they belong to

**Severity:** minor. **Status:** fixed.

- **Where:** app/lessons/[lesson]/[part]/page.tsx; components/LessonNav.tsx
- **Steps:** Open these four pages in both lessons.
- **Expected:** The title or the page names the lesson.
- **Actual:** Titles and headings are the same in both, and the page never names the lesson.
- **Cause:** The names were unique while there was one lesson.
- **Proposed fix:** Add the lesson's name to the page title and above the heading or menu.

#### PO-R3-4: "Everything from this lesson will come back there" isn't true of Lesson 1

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/6-assistant.yaml, "What comes next"
- **Steps:** Search Lesson 1 for embedding, attention, softmax, sampling and temperature.
- **Expected:** A promise that holds.
- **Actual:** One hit, in a wrong option of a review question.
- **Cause:** The sentence is about the whole course and names Lesson 1.
- **Proposed fix:** Say that tokens, invented answers and the script come back in Lesson 1, and the rest in later lessons.

#### PO-R3-6: The next-word demo stops at 40 words without saying why

**Severity:** minor. **Status:** fixed.

- **Where:** components/Demos.tsx, NextWord
- **Steps:** Keep choosing the first word, as the task asks.
- **Expected:** A message at the limit.
- **Actual:** After 39 choices the buttons switch off, and the caption still says "Choose a word to add it."
- **Cause:** A limit without a message.
- **Proposed fix:** Say at the limit: "That is enough: 40 words. The model itself would never stop."

#### AR-2: Today ignores a Lesson 1 that has only an evaluation or saved code

**Severity:** minor. **Status:** fixed.

- **Where:** lib/status.ts, currentLesson
- **Steps:** Open Today with only a failed Lesson 1 evaluation, or with only typed code in s1-build.
- **Expected:** Lesson 1 counts as started.
- **Actual:** Both get "Start 'Learning from examples'", Foundation.
- **Cause:** Only step records count.
- **Proposed fix:** Count evaluations and drafts too, and share one helper with lessonStatus.

#### AR-3: The s6-break solution crashes when the instructions alone don't fit

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s6-break/solution.py
- **Steps:** Call prepare with instructions of five words and a limit of 3.
- **Expected:** A ValueError, as the task says.
- **Actual:** IndexError: pop from empty list.
- **Cause:** The room is negative, so it keeps removing from an empty list.
- **Proposed fix:** Use `while kept and ...`, and raise ValueError when there is no room. Add a test and correct the second hint.

#### AR-4: The d-chop solution does what Section 6 forbids

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/exercises/d-chop/solution.py; debug.yaml, ticket 3
- **Steps:** Print the roles for the third question of its own example. Then send one question that is too long.
- **Expected:** No answer without its question, and an error when the question doesn't fit.
- **Actual:** system, assistant, user, assistant, user. The long question is dropped without an error.
- **Cause:** The task covers only the room for the reply, and doesn't say so.
- **Proposed fix:** Say in the ticket that these two rules are left out here, or add them to starter, solution and tests.

#### AR-5: Project A's solution crashes just above temperature 0

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/exercises/project-a/solution.py, guided.py and starter.py
- **Steps:** Call write with a temperature of 0.001.
- **Expected:** It picks a best word, as s4-break teaches.
- **Actual:** ValueError: Total of weights must be greater than zero. 0.002 works.
- **Cause:** Every share to the power 1,000 becomes 0.
- **Proposed fix:** Use (share / best) ** (1 / temperature) in all three files and explain it. Add a test at 0.001.

#### AR-R3-1: Section 6 says the reply needs room, then leaves none

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/6-assistant.yaml, demo, 30-token example, s6-build and s6-break; components/Demos.tsx, Window
- **Steps:** Read "Room in the script is limited", then use the demo at 80.
- **Expected:** Room is kept, or the text says that it is left out.
- **Actual:** 80 of 80 tokens: "Everything fits, so the model sees the whole conversation." Later, s6-q2 and ticket 3 treat a full window as the fault.
- **Cause:** The reply was left out without a word.
- **Proposed fix:** Say before the demo and in both tasks that this is the room for what you send, with the reply's space already taken off. Rename the slider to match.

#### AR-R3-2: A review asks about top-p, which only an optional part explains

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/reviews.yaml, sampling-6; 4-choosing.yaml, s4-check
- **Steps:** Skip "Go deeper" in Section 4 and read sampling-6.
- **Expected:** Recall reviews ask only what was required.
- **Actual:** The term is only in the optional part. s4-check teaches the method without the name.
- **Cause:** The name was left out of the required task.
- **Proposed fix:** Add to s4-check: "Many services call this setting **top-p**."

#### QA-8: s5-attend passes when the word is ignored

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s5-attend/tests.py
- **Steps:** Use `sum(n)` as the score.
- **Expected:** It fails.
- **Actual:** 5 of 5 pass.
- **Cause:** Every test asks about "bank", which is [1, 1].
- **Proposed fix:** Test another word, such as "river". Add the mistake to mutants.json.

#### QA-9: Six more wrong versions pass

**Severity:** minor. **Status:** fixed. For the sixth version, see [Open from the audit](#open-from-the-audit).

- **Where:** content/lessons/00/exercises: s4-build, p-faq, project-a, x-learning
- **Steps:** Try s4-build with `r <= reached`; p-faq with repeated words counted once, or the plain dot product; project-a with three options only, or stopping only at a full stop; x-learning returning `step`.
- **Expected:** Each breaks a stated rule and fails.
- **Actual:** All pass every test.
- **Cause:** The tests avoid the exact edges, and the data lacks these cases.
- **Proposed fix:** Add: r equal to a border and a share of 0; a repeated word; a longer list with a larger dot product; a word with four followers; a reply that ends in "?"; exactly 22 steps. Add the mistakes.

#### QA-13: No test protects Today's choice of lesson

**Severity:** minor. **Status:** fixed.

- **Where:** tests/; lib/status.ts, currentLesson
- **Steps:** In a copy, change currentLesson to return open[0] and run npm test.
- **Expected:** A test fails.
- **Actual:** 103 of 103 pass.
- **Cause:** The function was added without a test.
- **Proposed fix:** Add unit tests for a new learner, Lesson 1 started, both started, each finished, and only an evaluation or saved code.

#### QA-14: check:engines never runs a foundation exercise

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-engines.mjs, dir
- **Steps:** Run it and read the first lines.
- **Expected:** The exercises of both lessons.
- **Actual:** "43 solutions pass", which are Lesson 1's.
- **Cause:** The folder is fixed.
- **Proposed fix:** Go through both folders.

#### QA-15: The temperature demo says that answers change when they don't

**Severity:** minor. **Status:** fixed.

- **Where:** components/Demos.tsx, Temperature
- **Steps:** Set 0.1 and ask 20 times, three times over.
- **Expected:** A message that fits.
- **Actual:** Each time: "good 20, salty 0, strange 0. Press again and they change."
- **Cause:** Fixed text.
- **Proposed fix:** Write "Press again. Do they change?"

#### QA-18: The s5-break solution doesn't always put an empty page last

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s5-break/solution.py; third hint in 5-meaning.yaml
- **Steps:** Search [1, 0] in {"empty": [0, 0], "other": [0, 1]}.
- **Expected:** The empty page is last, as the task says.
- **Actual:** ['empty', 'other']. A page with a negative similarity also comes after it.
- **Cause:** An empty page gets 0, which ties with an unrelated page.
- **Proposed fix:** Return a value below -1 for an empty page in the solution and the hint. Or soften the task.

#### QA-R3-3: Today sends someone who passed Lesson 1 to the beginners' lesson

**Severity:** minor. **Status:** fixed.

- **Where:** lib/status.ts, currentLesson; components/Today.tsx
- **Steps:** Open Today with all of Lesson 1 done and passed, and nothing from the foundation.
- **Expected:** The learner is told that they have finished. The foundation is at most an offer.
- **Actual:** "Start 'Learning from examples'", Foundation, with no word that it is optional.
- **Cause:** It falls back to the first unfinished lesson.
- **Proposed fix:** Leave out an untouched foundation lesson once a later lesson was started or passed, or mark it as optional.

#### QA-R3-4: The code book question has two right answers

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/extra.yaml, again-tokens-1
- **Steps:** Read the three options.
- **Expected:** One right option.
- **Actual:** The number 5 shows neither how often "o" occurs nor the page. Only the first is accepted.
- **Cause:** The filler is also true.
- **Proposed fix:** Replace it with something the number does show, such as "Whether it is the same phrase as the last 5".

### Notes for fixing

- BA-1, AR-2, QA-R3-3 and QA-13 concern one function. Fix them together.
- Step ids are permanent. Keep the id when you change a question.
- The four trips are in lib/demos.ts, deliveries.py, the lesson's table and the tests. A note is the smaller fix for BA-2.

## Findings rejected or changed in the audit

No finding was rejected completely.

| Finding | Decision |
|---|---|
| QA-1 | Raised from major to critical. It deletes a learner's work without a warning |
| QA-10 | Raised from minor to major. A right answer is refused, and the message is false. The order is unusual, but the learner has no way to find the reason |
| BA-2 | Lowered from major to minor. PO-3, QA-11 and the architect rated it minor too. Training is right, 4.13 is right, and the gap is 0.07 minutes |
| BA-R3-1 | Lowered from major to minor. Both formats exist, Lesson 1 shows its own format in its first request, and the error names the rule |
| QA-12 | Merged into BA-1 as major. An active learner is sent to the wrong lesson |
| QA-2 | Stays major, although the learner can still pass. A right repair is marked wrong in the evaluation |
| PO-5, wide screens | Rejected in part. At 1440 and 1920 pixels the text of p-surprise is fully visible. The defect stands for phones and 1280 |
| BA-R3-3, s5-q2 | Accepted in part. The answer key is right, because "trophy" comes before "it". Only the reason leans on a later word |
| PO-1 | Offering help after two failed checks is a known limit in README and not a defect. The text that contradicts it is one |

## Coverage in the audit

The evidence comes from the reviewer named, unless it says "Lead". A FAIL points to defects.

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | FAIL | Read every file and solved the questions. BA-2, BA-6, BA-8, BA-9, BA-10, BA-R3-3, QA-R3-4. Claims about providers were not looked up |
| Requirements traced to evidence | Business analyst | FAIL | All planned parts exist. Lead: changed from PASS because of QA-7, BA-4 and AR-R3-2 |
| Business logic | Business analyst | FAIL | The pass rules hold: 79% fails, and a part at 0% fails. BA-1, BA-3 |
| End-to-end | Business analyst | FAIL | Both lessons completed in Chromium. BA-4 |
| Requirement drift | Business analyst | FAIL | BA-5 |
| Mock data leakage | Business analyst | PASS | New learners see "Not started". No placeholders found |
| Data simulation is admitted | Business analyst | FAIL | The toy tokenizer, the word numbers and the prices are admitted. BA-7 |
| Incomplete implementation | Business analyst | PASS | Content check: 87 exercises, 290 mistakes, 0 problems. Lead: same result |
| Depth and practical value | Product owner | FAIL | Six sections, 13 practice steps, 3 tickets, 3 projects. PO-4, PO-7, PO-8, PO-9, PO-R3-1 |
| Wording and clarity | Product owner | FAIL | Most new words are explained at first use. PO-1, BA-5, BA-R3-5, PO-R3-4 |
| UI | Product owner | FAIL | 14 pages at 3 widths, all six demos. PO-5, PO-10, PO-R3-6 |
| UX | Product owner | FAIL | BA-1, PO-1 |
| Navigation | Product owner | FAIL | Back, forward, deep links and 404 work. Lead: changed from PASS because of BA-R3-4 and PO-R3-3 |
| Responsive | Product owner | FAIL | No page scrolls sideways at 360, 820 or 1280. PO-5 |
| Accessibility | Product owner | PASS | axe on 14 pages: only a scroller that Tab does reach, and one skipped heading level. Keyboard works. Not tested with a screen reader or in dark mode |
| Compatibility | Product owner | PASS | Firefox and WebKit: all checks passed. Lead: Firefox, 42 of 42. QA ran the foundation exercises in Firefox: 44 of 44. Not run in WebKit. Safari not tested |
| API | Architect | PASS | Bad, large and repeated input got 400, 413 or no change |
| Database | Architect | PASS | Built-in database only. PostgreSQL not tested |
| Integration | Architect | PASS | 144 browser checks passed on a full rerun |
| State management | Architect | FAIL | QA-1, BA-1, AR-2, QA-R3-3 |
| Concurrency | Architect | PASS | 20 parallel syncs from two devices, all kept |
| Security | Architect | PASS | Other learners' data, foreign origins and password guessing are refused. npm audit found 0 |
| Performance | Architect | PASS | Foundation pages load 552 to 581 KB. First paint under 0.3 s locally |
| Load | Architect | PASS | 250 of 250 syncs, p95 0.6 s |
| Stress | Architect | PASS | 500 of 500 syncs from 100 learners, p95 2.2 s |
| Reliability | Architect | FAIL | The site held up. Two solutions crash: AR-3, AR-5 |
| Recovery | Architect | PASS | Killed during saves: 61 of 61 confirmed saves kept |
| Deployment | Architect | PASS | The built site ran from a separate copy. No new build and no test of the public site |
| Data lifecycle | Architect | FAIL | Export, accounts and deletion work. Lead: changed from PASS because of QA-1 |
| Silent failures | Architect | FAIL | QA-1, AR-4 |
| Duplicate implementation | Architect | FAIL | The token table and the demo differ: PO-4 |
| Dead code | Architect | PASS | Type check for unused names printed nothing. Unused exports were not searched for |
| Hardcoded values | Architect | FAIL | BA-5. The number 34 in the token note is typed by hand |
| Architecture | Architect | PASS | Same formats, keys and sync as Lesson 1. No key occurs twice |
| Dependencies exist | Architect | PASS | No package was added |
| Technical debt | Architect | PASS | 103 of 103 unit tests. Lead: same result. The gap is QA-13 |
| Functional | QA | PASS | All 14 browser journeys passed, 8 of them on a rerun because the machine was overloaded |
| Negative | QA | PASS | Empty code, syntax errors, huge output and endless loops get clear messages |
| Boundary | QA | FAIL | The demos hold at their limits. QA-18, AR-3 |
| Exploratory | QA | FAIL | QA-1, BA-2 |
| Regression | QA | FAIL | Lesson 1 and older saved work are unharmed. Lead: no change in content/lessons/01 since its PASS. QA-1, BA-1 |
| Exercise tests accept right answers | QA | FAIL | QA-2, QA-3, QA-10. Lead: rerun, same results |
| Exercise tests refuse wrong answers | QA | FAIL | QA-4 to QA-9. Lead: rerun, all of these versions passed |
| Fake functionality | QA | PASS | All six demos calculate their values |
| False success messages | QA | FAIL | QA-15. Saving messages are true |
| Broken integrations | QA | PASS | Python, database and accounts work together, also after the browser's copy is erased |
| Test bias | QA | FAIL | QA-2, QA-3, QA-6, QA-8 |
| False test coverage | QA | FAIL | QA-4, QA-13, QA-14 |
| Mutation testing | QA | FAIL | 6 of 14 changes to the site were caught by unit tests. Lead: QA-13 repeated, and it survives |

## Requirement traceability in the audit

From the business analyst's evidence, with the open defects.

| Requirement in docs/PLAN.md | Evidence | Result |
|---|---|---|
| Six sections, each with the planned build | All found | Met |
| Each idea: everyday example, something to try, calculation, code to complete, code alone, Go deeper, own words | Step kinds listed by script, and read | Partly met: PO-1, code to complete appears only after two failed checks |
| For developers who know no AI, with no maths beyond averages and square roots | Read | Partly met: BA-5, PO-7 |
| Who knows the basics may start at Lesson 1 | The home page says so | Partly met: BA-1, AR-2, QA-R3-3 |
| 10 to 15 mixed practice items | 13 found | Met |
| Three debug tickets | Three found, and the numbers match when run | Met. AR-4 in one solution |
| Projects A, B and C | All found | Partly met: PO-R3-1, QA-3, QA-7 |
| Evaluation: 60 minutes, two versions, unseen | Both versions taken | Partly met: QA-1, QA-2, BA-4, PO-9 |
| Pass at 80% overall and 60% in each part | 79% failed, 80% with an empty part failed, 100% passed | Met |
| Anything missed creates targeted practice | Failed attempts taken | Partly met: BA-3 |
| Reviews after 1, 3, 7, 14 and 30 days | Unit tests, and reviews due the next day in the browser | Met. AR-R3-2 in one question |
| Skills become Demonstrated | All 6 in the browser run | Met |
| About 10 hours | The page says about 12. The planned share of practice was not measured | Met |
| Lesson 1 keeps its number and its saved work | No change to its content. Older progress is carried over | Met, except QA-1 |

## Round 4: first retest

2026-12-23, on commit 1b586a9. **Verdict: FAIL.** One critical, one major and six minor defects were open then. This section describes that commit. Each defect's status is current.

All four reviewers retested the 48 defects of the audit. **46 were fixed and 2 were still open** (BA-2 and QA-9). They also found 6 new ones after merging duplicates. I reproduced both open defects and all 6 new ones on my own copy. For most of the 46 I rely on the reviewers, who worked separately and agree. I reran QA-2, QA-3, QA-8, AR-5, PO-R3-1, PO-1's offer and parts of QA-7 myself, and the automatic checks below cover many others.

| Check | My result |
|---|---|
| Unit tests | 110 of 110 |
| Content check | 87 exercises, 311 deliberate mistakes, 207 right answers in other words, 31 partly written versions, 0 problems |
| Browser check, Chromium | 152 of 152 in one full run |
| Main path in Firefox 162 and WebKit | All checks passed. In both, 44 foundation solutions and 43 from Lesson 1 pass |

Lesson 1 is unharmed. Its only content change is one sentence, and its journey passes. Saved work from the first version of the site is carried over.

### What has to happen before a PASS

1. **Evaluations on two devices** (QA-R4-1): starting one must never delete another that is still open.
2. **The first training step** (BA-2): give the true reason for 4.13.

The six minor defects don't block a PASS, but each has a small fix.

### Open from the audit

**BA-2, major, raised from minor. Status: fixed.** At this commit the page admitted the gap between 4.0 and 4.13, but gave a false reason.

- **Where:** content/lessons/00/1-learning.yaml, "One training step, with real numbers", the paragraph "With the slider you could do slightly better"
- **Steps:** Use the table above that paragraph. Compare one trip of 1 km missed by 4 with four trips of 1 km missed by 1 each.
- **Expected:** A true reason.
- **Actual:** "In the nudge, a large miss counts for more than several small ones". The nudge is the average of miss × km, so both cases add 4. The learner has just calculated this.
- **Cause:** It is the squared miss, which training makes small, that gives a large miss more weight. The text says this of the nudge.
- **Proposed fix:** Write: "Training makes the average of the **squared** misses small. Squared, one miss of 4 counts 16, and four misses of 1 count only 4 together. The best number by that measure is 4.13." The number itself is right.

**QA-9, minor. Status: fixed.** At this commit five of the six wrong versions failed. p-faq still accepted one that counts a repeated word once.

- **Where:** content/lessons/00/exercises/p-faq/tests.py, test_repeated
- **Steps:** In the solution, replace `text.split()` with `dict.fromkeys(text.lower().split())`. Run the tests.
- **Expected:** It fails. The test is called "A word that is there twice counts twice".
- **Actual:** 8 of 8 pass. When the repeats are removed after the signs, 7 of 8 pass, as intended.
- **Cause:** The test uses "red, red and blue". The comma makes the two words different.
- **Proposed fix:** Use "red red and blue", and add this version to mutants.json.

### New: critical (1)

#### QA-R4-1: Starting an evaluation on a second device deletes one that is running on the first (also AR)

**Severity:** critical. **Status:** fixed.

- **Where:** components/Evaluation.tsx, start(); the single `$exam` record
- **Steps:**
  1. Sign in to one account in two browsers, A and B. In B, open /lessons/0/evaluation and leave it visible.
  2. In A, start the Lesson 1 evaluation, write an explanation and wait until it is saved.
  3. In B, press Start. Wait a few seconds, then reload A.
- **Expected:** B refuses, as a second tab does. The page promises: "Only one evaluation can be open at a time, so that no answers get lost."
- **Actual:** B shows no warning and starts. A then shows "Before you start". The evaluation and its explanation are gone, also from the download at /api/export, and no result is recorded. Code that was typed stays until the next start.
- **Also:** The same happens when B is offline, even after switching back to its page, and when both devices use the same lesson.
- **Not affected:** Two tabs in one browser, and a page in B that is opened, or returned to, while online after A has started.
- **Cause:** start() checks only this browser's copy. The newest `$exam` record replaces the older one.
- **Proposed fix:** In start(), wait for syncNow() and check again, for any open evaluation and not only another lesson's. If the database can't be reached, say that other devices can't be checked. When two different open evaluations meet, never drop one silently: keep the older one, or save its answers as an attempt. Add browser checks with two devices, one of them offline.

### New: minor (5)

#### BA-R4-1: After Reset, the partly written version is gone, but the page still asks to fill in its blanks (also AR)

**Severity:** minor. **Status:** fixed.

- **Where:** components/CodeStep.tsx, both offers, reset() and the note; lib/adapt.ts, codeHelp
- **Steps:** In s1-build or s5-attend, press "Start from the partly written version", then Reset. Press Check three times.
- **Expected:** The version can be opened again. The task already counts as completed with help, and its text still recommends it.
- **Actual:** The editor holds the starter without blanks, and no offer returns. The note still says "Replace each ___ with your own code."
- **Cause:** Both offers disappear once the version was used. That is older, but the version is now offered from the start.
- **Proposed fix:** Keep the button until the task is done. Show the note only while the code contains `___`.

#### PO-R4-1: Tables in the reading steps are cut off on phones, although they would fit

**Severity:** minor. **Status:** fixed.

- **Where:** app/globals.css, lines 93 and 163
- **Steps:** Open "What fits in 30 tokens?" in Section 6 at 360 or 390 pixels.
- **Expected:** Both columns are visible, as in the demos since PO-5.
- **Actual:** The Tokens column is off the screen, and nothing shows that the table scrolls. The calculation below needs it. In the reading steps of the six sections, all 18 tables that I measured are 480 pixels wide in a box of 294.
- **Cause:** PO-5 was fixed only inside .demo and .brief.
- **Proposed fix:** Set min-width: 0 for lesson tables below 600 pixels. All 18 then fit. Add a check at 360 pixels.

#### AR-R4-1: Today ignores newer work in a lesson if the code was only typed or run

**Severity:** minor. **Status:** fixed.

- **Where:** lib/status.ts, lastWork and currentLesson
- **Steps:** Answer a question in Lesson 1, then one in the foundation lesson. Go back to s1-build in Lesson 1, type code and press Run, but not Check. Open Today.
- **Expected:** Lesson 1, the lesson that was worked on last.
- **Actual:** "Carry on with 'Learning from examples'", Foundation. When both lessons hold only typed code, Lesson 1 is offered whichever is newer.
- **Cause:** Typed code counts as place 0, although each draft is stored with its time.
- **Proposed fix:** Compare times, and return 0 for equal values. Add both cases to tests/status.test.ts.

#### QA-R4-2: s5-attend and project-a pass code that breaks a stated rule

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s5-attend/tests.py, test_other_word; project-a/tests.py, test_write_question
- **Steps:** In the s5-attend solution, use `meaning[word]` in the scores. In the project-a solution, use `if word in ".?"`. Run the tests.
- **Expected:** Both fail. The first task says "Other words count as [0, 0]". The second says that a reply ends at a full stop, ? or !.
- **Actual:** 6 of 6 and 15 of 15 pass. The first then stops with a KeyError for "she".
- **Cause:** The tests ask only about words in the table, and no text contains "!".
- **Proposed fix:** Ask about "she" in "she sat", and train on "oh no ! yes". Add both mistakes to mutants.json.

#### QA-R4-3: No test notices when the fixes for PO-1 and BA-3 are undone

**Severity:** minor. **Status:** fixed.

- **Where:** tests/, scripts/check-browser.mjs, scripts/check_content.py
- **Steps:** In a copy, set fillFirst to false in lib/course.ts, and use the lesson's own practise list in place of practiseAfter in lib/adapt.ts and Evaluation.tsx. Build it and run the tests.
- **Expected:** Something fails.
- **Actual:** 110 of 110 unit tests and 152 of 152 browser checks pass, although s1-build no longer offers the version that its text recommends. With `fillFirst: true` removed from the lesson file, the content check passes too.
- **Cause:** practiseAfter is tested only by itself. The browser check opens a partly written version only in s2-build, after failed checks.
- **Proposed fix:** Check in the browser that s1-build and s5-attend offer it at once. Test the advice after version B with 0% for Explain. Let the content check require fillFirst wherever a task's text recommends the version.

### Decisions in round 4

No finding was rejected.

| Finding | Decision |
|---|---|
| Two devices, reported as minor by QA and the architect | Raised to critical. Answers are lost for good and without a warning, which is this team's definition. It needs a page left open or offline on another device, but the page promises that no answers get lost. AR-R5-1 in the Lesson 1 review was raised for the same reason |
| QA-1 | Fixed. Its own steps, in one browser, now work. The case with two devices is QA-R4-1 |
| BA-2: three reviewers passed it, the business analyst failed it | Open, and raised to major. The three checked that a reason is given, not whether it is true. The lesson's own table disproves it. BA-3 in the Lesson 1 review, a false reason for a right practice, was major too. It isn't critical, because 4.13 is right and no task or answer key depends on the reason |
| QA-9: three reviewers passed it, the architect failed it | Open. The others removed the repeats after the signs, which is caught. Removing them before is just as natural |
| PO-1 | Fixed. The version is there where the text recommends it. Losing it after Reset is BA-R4-1 |
| PO-5 | Fixed for the tables it named. The reading steps are PO-R4-1. The product owner counted 19 tables and I count 18. All are cut off |
| BA-1 | Fixed. Its steps use answers. Code that was not checked is AR-R4-1 |
| Browser checks that timed out for three reviewers | Not a defect. The machine was overloaded. In my run, all 152 passed at once |

### Coverage in round 4

The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys | Business analyst | FAIL | BA-2. Every changed statement and key was checked |
| Requirements traced to evidence, business logic, end-to-end, requirement drift | Business analyst | PASS | 68 foundation steps and 61 in Lesson 1 completed. 80% overall with a part at 0% doesn't pass |
| Mock data leakage, data simulation is admitted | Business analyst | PASS | The round numbers are now admitted. Practice and test lists no longer overlap, and the content check guards this |
| Incomplete implementation | Business analyst | FAIL | BA-R4-1 |
| Depth and practical value, UI, UX, navigation | Product owner | PASS | 23 pages at three widths, with a sample looked at |
| Wording and clarity | Product owner | FAIL | Lead: changed from PASS because of BA-2 |
| Responsive | Product owner | FAIL | PO-R4-1. No page scrolls sideways |
| Accessibility | Product owner | PASS | axe on 23 pages found only the two known items. No screen reader |
| Compatibility | Product owner | PASS | Firefox and WebKit. Lead: same result. Safari not tested |
| API, database, integration, security, performance | Architect | PASS | Bad input and other learners' data are refused. PostgreSQL not tested |
| State management | Architect | FAIL | AR-R4-1, BA-R4-1, QA-R4-1 |
| Concurrency, silent failures | Architect | FAIL | QA-R4-1. Two tabs in one browser are safe |
| Load, recovery, reliability | Architect | PASS | 200 of 200 syncs. After the site was killed, 158 of 158 confirmed saves were kept |
| Stress | Architect | NOT TESTED | Not repeated. It passed in the audit, and the fixes don't touch the server |
| Deployment | Architect | PASS | The existing build starts. The public site was not tested |
| Data lifecycle | Architect | FAIL | Older saved work loads. Lead: changed from PASS because of QA-R4-1 |
| Duplicate implementation, dead code, hardcoded values, architecture, dependencies, technical debt | Architect | PASS | Read the whole diff. No new package, format or key |
| Functional, negative, boundary, regression | QA | PASS | All 15 journeys pass |
| Exploratory, false success messages | QA | FAIL | QA-R4-1 |
| Exercise tests accept right answers | QA | PASS | About 20 more right versions pass |
| Exercise tests refuse wrong answers, test bias | QA | FAIL | QA-9, QA-R4-2 |
| Fake functionality, broken integrations | QA | PASS | Buttons, notes and links act on stored data |
| False test coverage, mutation testing | QA | FAIL | QA-R4-3. 9 of 14 changes were caught |

### Requirement traceability in round 4

Requirements that were only partly met in the audit:

| Requirement in docs/PLAN.md | Result now |
|---|---|
| Code to complete in each idea | Met. s1-build and s5-attend offer it from the start. BA-R4-1 after Reset |
| No maths beyond averages and square roots without an explanation | Met |
| Who knows the basics may start at Lesson 1 | Met. AR-R4-1 for code that wasn't checked |
| Projects A, B and C | Met. QA-R4-2 in the tests of Project A |
| Evaluation: 60 minutes, two versions, unseen | Partly met: QA-R4-1 |
| Anything missed creates targeted practice | Met |
| Lesson 1 keeps its number and its saved work | Partly met: QA-R4-1 can delete an open Lesson 1 evaluation |

## Round 4: second retest

2026-12-23, on commit 7a84ba6, which holds the fixes for the first retest. **Verdict: FAIL.** One critical, one major and seven minor defects were open then, all of them new. This section describes that commit. Each defect's status is current.

**All 8 defects of the first retest are fixed.** I repeated their steps on my own copy. The other 46 were fixed before, and no reviewer saw one come back. The reviewers also found 9 new ones, after merging 14 findings. I reproduced all 9.

| Check | My result |
|---|---|
| Unit tests | 114 of 114 |
| Content check | 87 exercises, 314 deliberate mistakes, 207 right answers in other words, 31 partly written versions, 0 problems |
| Browser check, Chromium | 173 of 173 in one full run |
| Main path in Firefox 162 and WebKit | All checks passed. In both, 44 foundation solutions and 43 from Lesson 1 pass |

The special questions about the new storage of evaluations:

| Question | Result |
|---|---|
| Does an evaluation from before the change survive? | Yes. For both lessons, the text, the code and the clock were there on a second device. It could be submitted and gave one result, and its old records were cleared |
| Two tabs in one browser | Safe. Text from both tabs and an option were all kept |
| Two devices, two evaluations | Safe. Online, the second device refuses. Offline, both are kept |
| Two devices, the same evaluation | **Not safe:** QA-R5-1 and AR-R5-1 |
| Lesson 1 and saved work | No file of Lesson 1 changed, and its journey passes. Its evaluation uses the same page, so QA-R5-1 loses answers there too |

### What has to happen before a PASS after this retest

1. **One evaluation on two devices** (QA-R5-1): an answer that was changed on only one device must survive.
2. **A finished evaluation stays finished** (AR-R5-1), and nobody's result is dropped without a word.

The seven minor defects don't block a PASS.

### How the 8 earlier defects were checked

| Defect | Status | My evidence |
|---|---|---|
| QA-R4-1 | Fixed | B says "The Lesson 1 evaluation is still open." A still has its text after a reload |
| BA-2 | Fixed | The text now names the squared misses. 124 / 30 = 4.13, one miss of 4 counts 16, four misses of 1 count 4 |
| QA-9 | Fixed | The version that removes repeats first now fails: 7 of 8 |
| BA-R4-1 | Fixed | In both tasks, "Open the partly written version again" is there after Reset and works. The note shows only with blanks |
| PO-R4-1 | Fixed | At 360 pixels, none of 31 tables on 19 pages is cut off, and no page scrolls sideways |
| AR-R4-1 | Fixed | Typing in Lesson 1 brings Today to Lesson 1, and typing in the foundation lesson brings it back |
| QA-R4-2 | Fixed | s5-attend 6 of 7 and project-a 14 of 15 with the reported mistakes. Two other mistakes are QA-R5-4 |
| QA-R4-3 | Fixed | With fillFirst off, the browser check fails. With it removed from the lesson, the content check fails. Without practiseAfter in lib/adapt.ts, a unit test fails. Evaluation.tsx alone is part of QA-R5-5 |

### Second retest, critical (1)

#### QA-R5-1: Carrying on with one evaluation on two devices deletes answers without a warning (also BA, PO, AR)

**Severity:** critical. **Status:** fixed.

- **Where:** components/Evaluation.tsx, set() and submit(); lib/progress.ts, changeExam(); lib/stored.ts, receive() and merge()
- **Steps:**
  1. Sign in to one account on a laptop and a phone. On the phone, open /lessons/1/evaluation and leave it visible.
  2. On the laptop, start the evaluation and write the first explanation. Leave the page on the screen.
  3. On the phone, press Start. It says "This evaluation was already open on another device, so you carry on with it here." Write the second explanation, answer the five questions and wait until all is saved.
  4. On the laptop, add a word to the first explanation. Wait a few seconds and reload the phone.
- **Expected:** The second explanation and the five answers survive, because nobody changed them on the laptop. The page promises "so that no answers get lost".
- **Actual:** They are gone from both devices and from /api/export. There is no warning. It is the same in both lessons.
- **Also:** If the laptop is left alone until time runs out, it submits its own old copy. The explanation from the phone is deleted, and scores zero.
- **Not affected:** Code, which has a record for each task. Two tabs in one browser.
- **Cause:** All answers of an evaluation are one record, and the newest record replaces the whole older one. A page that stays visible fetches nothing until it has something to save. So it writes back its old copy with one change. This is older than 7a84ba6, but the page now sends learners into it.
- **Proposed fix:** Keep each explanation, each question, the cause and the marks under a draft key of its own, as the code is. Or combine two copies answer by answer, with a time for each. Call syncNow() before submit() reads the answers, and fetch regularly while an evaluation is open. Keep reading both older formats. Add browser checks for step 4 and for the clock running out.

### Second retest, major (1)

#### AR-R5-1: A finished evaluation comes back when another device still has it open, and the second result is dropped (also PO, QA)

**Severity:** major. **Status:** fixed.

- **Where:** lib/progress.ts, changeExam(); lib/stored.ts, openExams(); components/Evaluation.tsx, finish()
- **Steps:**
  1. Open one evaluation on devices A and B.
  2. On A, submit and press "See my result".
  3. On B, whose page stayed visible, type in an explanation. Reload A.
  4. On B, submit, mark the explanations and press "See my result".
- **Expected:** B says that the evaluation was finished on another device. A finished evaluation stays finished.
- **Actual:** After step 3, A shows the evaluation as open again with its clock running, and Lesson 1's Start is disabled. After step 4, B shows A's result, 4%, although B's own work scored 24%. Only the attempt keeps the 24%. A submission that isn't marked yet is undone in the same way.
- **Cause:** Finishing stores an empty record. B's later save is newer and wins. changeExam looks only at this browser's copy. The result has a fixed id, eval-0-<start time>, so the second one is ignored.
- **Proposed fix:** Leave out every open evaluation whose result exists. Never let a copy that isn't submitted replace one that is. On B, say what happened. Add a unit test and a browser check.

### Second retest, minor (7)

#### BA-R5-1: With two evaluations kept, "See my result" shows no result, and the next one opens with the causes visible (also AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, finish() and showCause
- **Steps:** Start the foundation evaluation on two devices, the second one offline. Connect it and reload the first. There, press "I've looked. Show the possible causes", submit, and press "See my result".
- **Expected:** The score, and a sentence that the other evaluation follows. In that one, the causes are hidden, because "The answers could give the bug away".
- **Actual:** The second evaluation is on the screen at once, with its clock running. No score is shown until it is finished too. Its list of causes is already open.
- **Cause:** The next open evaluation is drawn as soon as the first is finished. showCause is reset only in start().
- **Proposed fix:** Show the result first, with a button to the other evaluation. Remember for which evaluation the causes were opened.

#### AR-R5-2: Start gives the version that was just taken on another device

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, start(), `evals.at(-1)?.version`
- **Steps:** Open /lessons/0/evaluation on B and leave it visible. On A, take and finish the evaluation. On B, press Start.
- **Expected:** Version B. A offers "Start the other version".
- **Actual:** B starts version A again, although it has already fetched the result of version A.
- **Cause:** start() waits for the sync, and then uses the results from before the wait.
- **Proposed fix:** Read the results again with getProgress() after the wait.

#### AR-R5-3: Today ignores newer work in an evaluation that is running

**Severity:** minor. **Status:** fixed.

- **Where:** lib/status.ts, lastWork
- **Steps:** Start the foundation evaluation. Answer the first question in Lesson 1. Go back, write an explanation in the evaluation, and open Today.
- **Expected:** The foundation lesson, which was worked on last and whose clock is running.
- **Actual:** "Carry on with 'What a model cannot know'", Lesson 1. Today doesn't mention the evaluation.
- **Cause:** An open evaluation counts by its start time, not by its latest change.
- **Proposed fix:** Use the time of its latest draft. Better still, show "Your evaluation is still open" on Today with a link.

#### QA-R5-2: An evaluation starts after the learner has left the page

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, start()
- **Steps:** Sign in, and let /api/sync answer after 5 seconds. Press Start. While it says "Checking your other devices…", click Section 1 in the menu. Wait 6 seconds.
- **Expected:** Leaving cancels the start.
- **Actual:** An evaluation is open and its 60 minutes are running. The Section 1 page doesn't say so.
- **Cause:** start() goes on after the wait, although its page is gone.
- **Proposed fix:** After the wait, stop if the page is no longer shown.

#### QA-R5-3: A learner who was signed out is told that the database can't be reached

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, start(); lib/sync.ts, upToDate
- **Steps:** Sign in, open /lessons/0/evaluation, delete the cookies and press Start.
- **Expected:** "You have been signed out", with a way to sign in.
- **Actual:** "The database can't be reached, so this page can't see whether an evaluation is open on another device." The server answers normally.
- **Cause:** One sentence serves for no connection, signed out and refused.
- **Proposed fix:** Give each state its own sentence.

#### QA-R5-4: s5-attend passes two more versions that break the task

**Severity:** minor. **Status:** fixed.

- **Where:** content/lessons/00/exercises/s5-attend/tests.py, test_unknown_word
- **Steps:** In the solution, use `meaning.get(word, [1, 1])` for the word itself. Or read `MEANING` in place of the third argument `meaning`. Run the tests.
- **Expected:** Both fail. "Other words count as [0, 0]", and the task gives the meanings as an argument.
- **Actual:** 7 of 7 pass for both.
- **Cause:** In "she sat" both words have only zeros, so every score is 0 whatever "she" counts as. Every test passes the same list, MEANING.
- **Proposed fix:** Test "she" in "she river", where both weights must be 0.5. Add a test with another list of meanings. Add both mistakes to mutants.json.

#### QA-R5-5: Parts of the new evaluation and Today code can break without a test noticing

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, evaluationsOnTwoDevices; tests/status.test.ts; tests/learning.test.ts
- **Steps:** In a copy, one at a time: make upToDate() always true, count an open evaluation as time 0, and keep the first time in stepAt and in evalAt. Run the unit tests. Then build it without the offline warning, the "already open" note and the clean-up of the code, and with outline.practise in Evaluation.tsx. Run the journeys evaluationsOnTwoDevices, twoEvaluations, projectsAndEvaluation and foundation.
- **Expected:** Something fails each time.
- **Actual:** All unit tests pass each time, and so do all 33 checks of the four journeys.
- **Cause:** The journeys accept every dialog without checking that one appeared. No status test repeats a step or compares an open evaluation with other work.
- **Proposed fix:** Check the warning, the note, the cleared code and the "Practise next" link after version B. Add the missing status tests.

### Decisions in the second retest

No finding was rejected.

| Finding | Decision |
|---|---|
| One evaluation on two devices, reported by all four | Critical. Answers are lost for good and without a warning. It is older than the last fix, but the page now tells learners to do exactly this |
| Is QA-R4-1 fixed? The architect says no | Fixed. Its steps are about starting an evaluation, and that no longer deletes one. Losing answers inside the same evaluation is QA-R5-1 |
| A finished evaluation comes back: minor for the architect, part of the critical one for QA | Its own defect, raised to major. It needs its own fix. A learner sees a wrong result, and the better one doesn't count. By reading the code, a pass would be dropped too. It isn't critical, because the attempt is kept |
| The product owner's case where B is offline when A finishes | Merged into AR-R5-1. I tested it with B online |
| Hidden causes, reported alone by the architect | Merged into BA-R5-1. Both show in the same moment |
| Browser checks that timed out for the reviewers | Not a defect. The machine was overloaded. In my run all 173 passed at once |

### Coverage in the second retest

The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys, requirement drift, mock data leakage, data simulation is admitted, end-to-end | Business analyst | PASS | One paragraph of lesson text changed, and it is true. Both evaluation versions were read again |
| Requirements traced to evidence, business logic | Business analyst | FAIL | QA-R5-1 |
| Incomplete implementation | Business analyst | FAIL | BA-R5-1 |
| Depth and practical value, wording and clarity, UI, navigation, responsive | Product owner | PASS | 23 pages at five widths. New texts are plain |
| UX | Product owner | FAIL | QA-R5-1 |
| Accessibility | Product owner | PASS | axe on 6 pages in light and dark mode: only the known item. No screen reader |
| Compatibility | Product owner | PASS | Firefox and WebKit. Lead: same result. Safari not tested |
| API, security, database, performance, load | Architect | PASS | 200 of 200 saves with 40 learners at once. PostgreSQL not tested |
| Reliability, recovery | Architect | PASS | After the site was killed, 105 of 105 confirmed saves were kept |
| Stress | Architect | NOT TESTED | Not repeated. It passed in the audit, and the fixes don't touch the server |
| State management, concurrency, silent failures, data lifecycle | Architect | FAIL | QA-R5-1, AR-R5-1, AR-R5-2, AR-R5-3, BA-R5-1 |
| Integration | Architect | FAIL | Lead: QA-R5-1, between two browsers through the database |
| Deployment, dependencies, duplicate or dead code, hardcoded values, architecture, technical debt | Architect | PASS | The diff adds no package. The public site was not tested |
| Functional, boundary, regression | QA | PASS | All journeys pass. Lesson 1 and older saved work are unharmed |
| Negative | QA | FAIL | QA-R5-2, QA-R5-3 |
| Exploratory, false success messages, broken integrations | QA | FAIL | QA-R5-1, AR-R5-1, BA-R5-1, QA-R5-3 |
| Fake functionality | QA | PASS | Evaluations and results are in the browser and in the download |
| Exercise tests accept right answers | QA | PASS | Seven more right versions pass |
| Exercise tests refuse wrong answers, test bias | QA | FAIL | QA-R5-4 |
| False test coverage, mutation testing | QA | FAIL | QA-R5-5. 5 of 12 changes to lib survived. Lead: repeated 4 of the 5, and all survive |

### Requirement traceability in the second retest

| Requirement in docs/PLAN.md | Result now |
|---|---|
| Code to complete in each idea | Met |
| Who knows the basics may start at Lesson 1 | Met. AR-R5-3 while an evaluation is open |
| Projects A, B and C | Met |
| Evaluation: 60 minutes, two versions, unseen | Partly met: QA-R5-1, AR-R5-1, AR-R5-2 |
| Lesson 1 keeps its number and its saved work | Partly met: QA-R5-1 and AR-R5-1 also apply to its evaluation |

## Round 4: third retest

2026-12-23, on commit a1e607d, which holds the fixes for the second retest. **Verdict: FAIL.** One critical, two major and three minor defects were open then, all of them new. This section describes that commit. Each defect's status is current.

**All 9 defects of the second retest are fixed.** The other 54 were fixed before, and no reviewer saw one come back. The four reviewers reported 13 findings, which are 6 defects after merging. I reproduced all 6.

| Check | My result |
|---|---|
| Unit tests | 118 of 118 |
| Content check | 87 exercises, 316 deliberate mistakes, 207 right answers in other words, 31 partly written versions, 0 problems |
| Browser check, Chromium | 186 of 186 in one full run |
| Main path in Firefox 162 and WebKit | All checks passed. In both, 44 foundation solutions and 43 from Lesson 1 pass |

The special questions about saving each answer on its own:

| Question | Result |
|---|---|
| Does an evaluation from before survive? | Alone, yes. In both lessons the text, two options, the code and the clock were there on a second device. It could be finished and left nothing behind. **Next to another open evaluation it is not safe:** finishing the old one empties the other (BA-R6-1) |
| Two tabs in one browser | Safe. QA and the business analyst typed in both at the same time, and everything was kept |
| Two devices, the same evaluation, while writing | Safe. Answers from both are kept and submitted |
| Two devices, the same evaluation, when submitting | **Not safe without a connection:** QA-R6-1 and QA-R6-2 |
| Lesson 1 and saved work | Its content is unchanged and its journey passes. Its evaluation uses the same page, so the open defects apply there too |

### What has to happen before a PASS after the third retest

1. **Finishing one evaluation must never clear another** (BA-R6-1).
2. **The first submission counts** (QA-R6-1), also when a second one arrives later.
3. **A result that changes says why** (QA-R6-2). This was already a condition in the second retest.

The three minor defects don't block a PASS.

### How the 9 defects of the second retest were checked

| Defect | Status | Evidence |
|---|---|---|
| QA-R5-1 | Fixed | Lead: its steps in both lessons. Both explanations and 5 of 5 options are on both devices. Five answers given on the phone just before the laptop submitted were graded |
| AR-R5-1 | Fixed | Lead: its steps in both lessons. B says "This evaluation was finished on another device." A stays finished after a reload, with one result. Two cases that need a device offline are QA-R6-1 and QA-R6-2 |
| BA-R5-1 | Fixed | Lead: browser checks "the result comes first, then the other evaluation" and "the other one follows, with its causes hidden" |
| AR-R5-2 | Fixed | Lead: browser check "the other version follows a result from another device" |
| AR-R5-3 | Fixed | Lead: after writing in the evaluation, Today moves from Lesson 1 to "Learning from examples" and shows "Your Foundation evaluation is still open" |
| QA-R5-2 | Fixed | Lead: browser check "leaving the page cancels the start". QA: also with a delay of 5 seconds |
| QA-R5-3 | Fixed | Lead: browser check "someone who was signed out can sign in first" |
| QA-R5-4 | Fixed | Lead: both mistakes are in mutants.json, and the content check catches them. QA: each gets 7 of 8 |
| QA-R5-5 | Fixed | Product owner, architect and QA: every change it names now makes a test fail. Lead: repeated the one for an open evaluation's time. Other gaps are QA-R6-3 |

### Third retest, critical (1)

#### BA-R6-1: Finishing an evaluation from the oldest format deletes every answer and all code of another open one (also PO, AR, QA)

**Severity:** critical. **Status:** fixed.

- **Where:** lib/stored.ts, examDrafts(), and the same prefix in openExams(); called by clearExam() in lib/progress.ts
- **Steps:**
  1. Sign in to one account on a laptop and a phone. On the phone, open /lessons/0/evaluation and go offline.
  2. The laptop has a Lesson 1 evaluation in progress in the first format: the draft `$exam`, with its code under `exam:1:eval-a-build`. The site no longer creates this format, so put it into the browser's storage. Open /lessons/1/evaluation there.
  3. On the phone, press Start and "Start anyway". Write both explanations, answer a question and type code. Connect it and wait until all is saved.
  4. On the laptop, submit and press "See my result". Look at the phone after 10 seconds.
- **Expected:** Only the finished evaluation is cleared. The page promises "both are kept".
- **Actual:** The phone's evaluation is still open and its clock is running, but its explanations, option and code are gone from both devices and from /api/export. There is no warning.
- **Also:** The same happens when both evaluations belong to one lesson. There the laptop has just said "The other one is kept and comes next."
- **Not affected:** Two evaluations in the newer formats.
- **Cause:** For the key `$exam`, the prefix `${e.key.slice(1)}:` is "exam:", and the drafts of every evaluation begin with that. This is new in a1e607d. Before, three exact keys were cleared.
- **Proposed fix:** For `$exam`, match only its own code: keys that begin with `exam:<lesson>:` and are not followed by a start time and `:` or `/`. Use one function for this in examDrafts() and openExams(). Add a unit test with `$exam` beside a newer evaluation, once of the same lesson and once of the other.

### Third retest, major (2)

#### QA-R6-1: A later submission from a device that was offline replaces the first one

**Severity:** major. **Status:** fixed.

- **Where:** lib/progress.ts, submitExam(); lib/stored.ts, receive() and merge(); lib/server/sync.ts
- **Steps:**
  1. Open one foundation evaluation on A and B. On B, press Run once so that Python is loaded, and go offline.
  2. On A, put in the right code and answers, write both explanations, submit, and stay on "Mark your explanations".
  3. On B, press Submit, or let the clock run out. Connect B again.
  4. After 10 seconds, tick all points on A and press "See my result".
- **Expected:** What was submitted first stays, as the comment on submitExam() says.
- **Actual:** A had 100% for Build, Diagnose and Questions. After B came back, these were 0%, 18% and 0%. A shows "Not passed yet: 24%" with no explanation. With all points ticked, it would have been a pass. It is the same when B's clock runs out by itself.
- **Not lost:** The code that was checked stays in the earlier attempts.
- **Cause:** submitExam() looks only at this browser's copy. The submission is then a draft like any other, and the latest one wins.
- **Proposed fix:** Store the submission as an event with a fixed id, as the result is, so that the database keeps the first. Or keep the earlier of two submitted copies in receive(), merge() and the server. Add a unit test and a browser check.

#### QA-R6-2: A result, even a pass, is replaced by another device's result without a word (also AR)

**Severity:** major, raised from minor. **Status:** fixed.

- **Where:** lib/stored.ts, receive(); components/Evaluation.tsx, doneElsewhere
- **Steps:**
  1. On A, complete a foundation evaluation with right answers and submit. Open it on B too, so that both show "Mark your explanations". Take B offline.
  2. On B, tick all points and press "See my result".
  3. On A, press "See my result" without ticking anything, and confirm.
  4. Connect B.
- **Expected:** One result counts, and B says which one and why.
- **Actual:** B showed "Passed: 100%". After it connects, it shows "Not passed yet: 80%" and advice to practise. There is no message.
- **Cause:** receive() takes the database's result. The sentence "This evaluation was finished on another device" is left out, because B finished it as well.
- **Proposed fix:** Remember the score that this page recorded. If the stored one differs later, say: "This evaluation was finished first on another device. That result counts." Add a browser check with one device offline.

### Third retest, minor (3)

#### BA-R6-2: An explanation or an option can still change after the evaluation was submitted (also AR)

**Severity:** minor. **Status:** fixed.

- **Where:** lib/stored.ts, openExams()
- **Steps:** Open one evaluation on A and B, with an explanation and an option chosen. Take B offline. Submit on A and stay on "Mark your explanations". On B, change both answers and connect. Wait 10 seconds, then finish on A.
- **Expected:** The submitted answers stay. The page says "You can't change it afterwards."
- **Actual:** A's quote changes from "SUBMITTED" to "LATE", and the learner marks the new text. The attempt holds only the new text and the new option, although the score is for the old option. The submitted text is nowhere in /api/export.
- **Cause:** The submitted record holds the answers, but openExams() still puts the separate drafts on top.
- **Proposed fix:** Once an evaluation is submitted, take only the marks from the separate drafts. Add a unit test.

#### BA-R6-3: Today says that the clock is running when the time is long over (also PO, AR)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Today.tsx, section #exam; components/Evaluation.tsx, the panels about another open evaluation
- **Steps:** Have a foundation evaluation that began 26 hours ago and was never submitted. Open Today, and then /lessons/1/evaluation.
- **Expected:** The page says that the time is over.
- **Actual:** Today: "Its clock is running. When time runs out, what you have so far is submitted." The Lesson 1 page: "The Foundation evaluation is still open." As soon as the learner opens the evaluation, it is submitted.
- **Cause:** The texts depend only on whether it was submitted, and not on its start time.
- **Proposed fix:** When the start time plus evalMinutes has passed, say: "Its time is over. Open it to submit what you have and see your result."

#### QA-R6-3: No test notices when two protections of the submission are removed

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, evaluationsOnTwoDevices; tests/stored.test.ts
- **Steps:** In a copy, remove syncNow() from submit() and from finish() in components/Evaluation.tsx, and the check for `now.submitted` in submitExam(). Build it. Run the journeys evaluationsOnTwoDevices, twoEvaluations and projectsAndEvaluation.
- **Expected:** Something fails.
- **Actual:** All 34 checks pass, also "what the other device wrote is submitted too". The harm is real: five right answers from the phone, given just before the laptop submits, score 100% on the site and 0% on this copy. In the unit tests, two more changes go unnoticed: leaving the code out of changedAt, and ignoring marks inside an evaluation from before.
- **Cause:** The check looks at the quoted explanation, which also arrives after the submission. Nothing checks what was graded.
- **Proposed fix:** Let the phone answer the questions just before the laptop submits, and check the share for Questions. Add the check for QA-R6-1, and unit tests for the other two.

### Decisions in the third retest

No finding was rejected.

| Finding | Decision |
|---|---|
| BA-R6-1: critical for the business analyst, major for the other three | Critical. It needs an evaluation from the first format and a second one from another device, so it is rare. But work is lost for good and without a warning, which is this team's definition. QA-1, QA-R4-1 and QA-R5-1 were judged in the same way |
| QA-R6-1, reported only by QA | Confirmed as major. It isn't critical, because the checked code stays in the attempts and the explanations were kept |
| QA-R6-2: minor for QA and the architect | Raised to major. Both had seen only fails change. In my run a learner was told "Passed: 100%", and then the pass was gone. AR-R5-1 was major for the same harm |
| Is AR-R5-1 fixed? QA says no, the other three say yes | Fixed. Its own steps now work. What remains needs a device offline and other fixes, so it has its own numbers |
| Is QA-R5-5 fixed? QA says no | Fixed. Every change it names is now noticed. The new gaps are QA-R6-3 |

### Coverage in the third retest

The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys, requirement drift, mock data leakage, data simulation is admitted, end-to-end | Business analyst | PASS | Read all lesson text. The only content change is in the tests of s5-attend |
| Requirements traced to evidence | Business analyst | FAIL | BA-R6-1 |
| Business logic | Business analyst | FAIL | BA-R6-2. Lead: also QA-R6-1 |
| Incomplete implementation | Business analyst | FAIL | BA-R6-3 |
| Depth and practical value | Product owner | PASS | Read the sections, debug lab, evaluation, projects and reviews. practice.yaml and extra.yaml only in part, but the business analyst read them |
| UI, navigation, responsive | Product owner | PASS | 13 pages at 320, 768 and 1280 pixels |
| Wording and clarity | Product owner | FAIL | BA-R6-3 |
| UX | Product owner | FAIL | BA-R6-1 |
| Accessibility | Product owner | PASS | axe on 13 pages: only the two known items. No screen reader, and no full run by keyboard |
| Compatibility | Product owner | PASS | Firefox and WebKit. Lead: same result. Safari not tested |
| API, database, integration, security, performance | Architect | PASS | The server didn't change. Fetching every 8 seconds sent 4 small requests in 25 seconds. PostgreSQL not tested |
| Load | Architect | PASS | 30 learners at once: 120 of 120 answered, 95% within 26 ms |
| Reliability, recovery | Architect | PASS | After the site was killed, 393 of 393 confirmed answers were kept |
| Stress | Architect | NOT TESTED | Not repeated. It passed in the audit, and the server code didn't change |
| State management, concurrency, data lifecycle, silent failures | Architect | FAIL | BA-R6-1, QA-R6-2, BA-R6-2, BA-R6-3. Lead: also QA-R6-1 |
| Deployment, dependencies, duplicate or dead code, hardcoded values, architecture, technical debt | Architect | PASS | Read the whole diff. No new package. The public site was not tested |
| Functional, boundary, two tabs | QA | PASS | All journeys pass. Double clicks start and record only once |
| Negative, broken integrations | QA | FAIL | QA-R6-1 |
| Exploratory, regression | QA | FAIL | BA-R6-1, which is new in this commit |
| False success messages | QA | FAIL | QA-R6-2 |
| Fake functionality | QA | PASS | Answers, marks and results are in the browser and in the download |
| Exercise tests accept right answers and refuse wrong ones, test bias | QA | PASS | Four more right versions of s5-attend pass. All 316 mistakes are caught |
| False test coverage, mutation testing | QA | FAIL | QA-R6-3. 18 of 24 changes were caught. Lead: 5 of the 6 others repeated, and all 5 survive |

### Requirement traceability in the third retest

| Requirement in docs/PLAN.md | Result now |
|---|---|
| Who knows the basics may start at Lesson 1 | Met |
| Evaluation: 60 minutes, two versions, unseen | Partly met: BA-R6-1, QA-R6-1, QA-R6-2 |
| Lesson 1 keeps its number and its saved work | Partly met: BA-R6-1 can empty an open Lesson 1 evaluation. All other saved work is unharmed |

All other requirements are met, as before.

## Round 4: fourth retest

2026-12-23, on commit 56bd477, which holds the fixes for the third retest. **Verdict: FAIL.** One critical, two major and eight minor defects are open, all of them new in this report.

**All 6 defects of the third retest are fixed.** Their own steps now work. The other 63 were fixed before, and no reviewer saw one come back. The four reviewers reported 21 findings, which are 11 defects after merging. I reproduced all 11.

| Check | My result |
|---|---|
| Type check and unit tests | Clean, and 122 of 122 |
| Content check | 87 exercises, 316 deliberate mistakes, 207 right answers in other words, 31 partly written versions, 0 problems |
| Browser check, Chromium | 196 of 196 in one full run |
| Main path in Firefox 162 and WebKit | All checks passed, one after the other. In both, 44 foundation solutions and 43 from Lesson 1 pass |

The special questions about submissions that keep the first one:

| Question | Result |
|---|---|
| Does an evaluation from before survive? | Yes. In both lessons, four older formats kept their text, options and marks, could be finished with 100%, and left nothing behind. An old one next to a newer one no longer harms it |
| Two tabs in one browser | No answer is lost. One tab may say that another device submitted, which is false (BA-R7-1) |
| Two devices, the first submission | It stays, also when the second device submits later or its clock runs out. **But it loses when the second device also finishes without a connection** (AR-R7-1) |
| Two devices, answers that aren't in the first submission | **Deleted without a word** (QA-R7-1) |
| Is `$replaced:<lesson>` local? | **No.** It reaches the database and every device (QA-R7-2) |
| Lesson 1 and saved work | Its content is unchanged and its journey passes. Its evaluation uses the same page, and I saw QA-R7-1 and QA-R7-2 there too |

### What has to happen before a PASS after the fourth retest

1. **No answer disappears without a word** (QA-R7-1). What isn't part of the first submission doesn't have to count. But the page must say so, and the record must keep it.
2. **The first submission counts, also when the other device has already finished** (AR-R7-1). This is the rest of condition 2 of the third retest.
3. **Only the device whose result was replaced says so** (QA-R7-2).

The eight minor defects don't block a PASS. Four of the messages about two devices (QA-R7-2, PO-R7-1, BA-R7-1, BA-R7-2) can be fixed together: decide from stored data which submission and which result this browser had, and keep that note out of what is sent.

### How the 6 defects of the third retest were checked

| Defect | Status | Evidence |
|---|---|---|
| BA-R6-1 | Fixed | Lead: its steps, with the newer evaluation in each lesson. After the old one was finished, the phone still had both explanations, the option and `phone_code = 1`, and /api/export held all five drafts |
| QA-R6-1 | Fixed | Lead: its steps. Both devices quote A's text, B says that the other device was first, and A gets "Passed: 100%". It is the same when B's clock runs out. One more click on B is AR-R7-1 |
| QA-R6-2 | Fixed | Lead: its steps. B now says why its result changed, also after a reload. The new sentence has faults of its own: QA-R7-2 and PO-R7-1 |
| BA-R6-2 | Fixed | Lead: its steps. A late explanation, option and code change nothing, and the attempt holds the submitted text. Changes during the hidden tests are BA-R7-4 |
| BA-R6-3 | Fixed | Lead: its steps in both lessons. Today: "Its time has run out. Open it to submit what you have and to see your result." Two other places are PO-R7-2 |
| QA-R6-3 | Fixed | Lead: built a copy without the two protections. Three browser checks fail, also "answers given just before on the other device are graded". Leaving out the code in changedAt, or the marks in an older evaluation, now fails a unit test |

### Fourth retest, critical (1)

#### QA-R7-1: Answers and code that weren't in the first submission are deleted without a word

**Severity:** critical, raised from major. **Status:** fixed.

- **Where:** lib/stored.ts, openExams(); lib/progress.ts, clearExam(); components/Evaluation.tsx, "Mark your explanations"
- **Steps:**
  1. Open one evaluation on A and B, signed in to one account, with "Shared" as the first explanation. On B, press Run once, and then go offline.
  2. On B, write the second explanation and type code, without pressing Run or Check. **After that**, submit on A.
  3. Connect B, and press "See my result" there.
- **Expected:** The first submission counts. The page says that it was submitted on another device and that what was written here isn't part of it. The text and the code stay in the record. The README promises that evaluation answers and unfinished work are saved.
- **Actual:** B jumps to "Mark your explanations" and says "You left this blank, so it scores zero." about the text that the learner wrote. There is no other message. After the result, the text and the code are gone from B's browser and from /api/export.
- **Also:** When B submits first, but offline, A's own submission is replaced. After a reload of A, its two explanations become B's text and a blank, without a message. After the result, A's text is nowhere in /api/export.
- **Not affected:** Code that was run or checked, which is in the attempts. Until "See my result", the text of the first case is still in the database.
- **Cause:** After a submission, openExams() ignores the separate answers, and clearExam() then deletes them. The attempt holds only what was submitted. The message depends on sentAt, which exists only on a page that submitted.
- **Proposed fix:** When a separate answer or code differs from the submission, say so on the marking page and show it. In finish(), store what didn't count in the attempt before clearing. Keep a submission that was replaced in the same way. Add a browser check for both cases that looks in /api/export.

### Fourth retest, major (2)

#### AR-R7-1: A first submission worth 100% still loses to a later one, if the second device also finishes offline

**Severity:** major. **Status:** fixed.

- **Where:** components/Evaluation.tsx, finish(); lib/progress.ts, record() with resultId(); lib/stored.ts, receive()
- **Steps:**
  1. Open one foundation evaluation on A and B. On B, press Run once and go offline.
  2. On A, put in the right code, cause and answers, write both explanations and submit. Stay on "Mark your explanations".
  3. On B, press Submit and then "See my result". Connect B and wait 10 seconds.
- **Expected:** The first submission counts, as the comments on submission() and submitExam() say.
- **Actual:** A shows "This evaluation was finished on another device. This is its result." and "Not passed yet: 4%", with 0% for Build, 18% for Diagnose and 0% for Questions. A had 100% in all three, and would have passed after marking.
- **Also:** A's submission stays in the database as a draft that nothing shows or clears.
- **Cause:** The first submission wins only among submissions. For results, the first to reach the database wins, whichever submission it was made from.
- **Proposed fix:** score.at already holds the time of the submission. When a result comes from a later submission than the one that this browser or the database holds, keep the evaluation open for marking, and let the result of the earlier one count. The server needs the same rule. Add a browser check.

#### QA-R7-2: The device whose result counts is told that its result does not count (also BA, PO, AR)

**Severity:** major. **Status:** fixed.

- **Where:** lib/stored.ts, receive() and have(); lib/server/sync.ts, differs(); components/Evaluation.tsx, the sentence for replacedKey
- **Steps:**
  1. Submit an evaluation on A, and open it on B, so that both show "Mark your explanations". Take B offline.
  2. On B, tick all points and press "See my result". On A, press it without ticks.
  3. Connect B, wait until all is saved, and reload A.
- **Expected:** Only B says that its result was replaced. The mark stays in B's browser.
- **Actual:** A says too: "You finished this evaluation on two devices. The other device was first, so its result counts and not the one that this device showed." A's own result is the one that counts, and A never showed another. The sentence stays. It is the same in Lesson 1.
- **Also:** B believes that the database lost work and sends everything again: its sync answers are lost: false, lost: true, lost: false, and its resends counter goes from 0 to 1. /api/export then holds `$replaced:0`.
- **Cause:** receive() puts `$replaced:<lesson>` into the drafts without marking it as unsent. have() then lists it as a draft that the database holds. The server doesn't have it, so it answers "lost".
- **Proposed fix:** Keep the mark in a field of its own in Stored, which clean(), merge() and sameWork() know and which is never sent. Ignore keys that begin with `$replaced:` when they come from the server. Add a unit test for have() and sendAll(), and a browser check that the first device shows no such sentence after a reload.

### Fourth retest, minor (8)

#### PO-R7-1: "The other device was first" is false when the offline device finished first

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, the sentence "You finished this evaluation on two devices"
- **Steps:** The steps of QA-R7-2. B finishes offline, and A finishes after that. Connect B.
- **Expected:** A true reason.
- **Actual:** B says "The other device was first", although the learner finished on B before A.
- **Cause:** The result that reaches the database first counts, not the one that was finished first.
- **Proposed fix:** Write: "The other device's result was saved first, so that one counts and not the one that this device showed." Adjust it if AR-R7-1 changes the rule.

#### BA-R7-1: "You submitted this evaluation on two devices" appears when that did not happen (also PO, AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, sentAt
- **Steps:**
  - Case 1: On A, submit and finish an evaluation, and press "Start the other version" without leaving the page. Open that one on B and submit it there. Look at A.
  - Case 2: As a guest in one browser, open one evaluation in two tabs, and let the clock run out in both.
- **Expected:** No such sentence. In case 1, A never submitted. In case 2, there is only one device.
- **Actual:** A, and one of the two tabs, say: "You submitted this evaluation on two devices. The other device was first, so what you see here was submitted there."
- **Cause:** sentAt is one time for the whole page. It isn't tied to an evaluation, and it is set even when another tab was first.
- **Proposed fix:** Keep the evaluation's key with the time, and compare only for the same key. Let submitExam() say whether it stored something. For a tab, say nothing or "in another window or on another device".

#### BA-R7-2: After a reload, nothing says that a submission was replaced

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, sentAt
- **Steps:** Open one evaluation on A and B. Take B offline and write "B long". Submit on A, and then on B. Close B's page, connect B and open the evaluation again.
- **Expected:** The same message as on a page that stayed open.
- **Actual:** The quote on B changes from "B long" to "A" without a message.
- **Cause:** The time of this device's own submission is held only in the page's memory.
- **Proposed fix:** Store a local note when a different submission arrives in receive(), as for a replaced result.

#### BA-R7-3: Marks made for one text count for another (also AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** lib/stored.ts, openExams(), ticks
- **Steps:** On A, write two short explanations. Open the evaluation on B and go offline. On B, write two other explanations. Submit on A, and then on B. On B, tick all points and connect. After 10 seconds, press "See my result" on A.
- **Expected:** A's texts are unmarked, so the page asks first, or Explain scores 0%.
- **Actual:** A shows "A says little" with all 6 points ticked, and gives 100% for Explain without a question. That is 20% of the total.
- **Cause:** Marks are stored by the number of the explanation, and not for the submission that they judge. The unit test "the first submission counts" expects this mixture.
- **Proposed fix:** Store the submission's time with the marks, and ignore marks for another one. Keep reading the old form. Change the unit test.

#### BA-R7-4: Answers can still change while the hidden tests run

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, submit(); lib/progress.ts, submitExam()
- **Steps:** Start the foundation evaluation and don't press Run. Choose the five right options, write "before" and submit. While it says "Running the hidden tests…", choose a wrong option for question 1 and change the explanation. Then finish.
- **Expected:** The submitted answers stay. The page has just said "You can't change it afterwards."
- **Actual:** The quote is "changed after submitting". Questions scores 100%, but the stored attempt holds the wrong option 2 for question 1.
- **Cause:** submit() grades the answers from before the tests, and submitExam() reads and freezes the ones from after them. This is older than 56bd477.
- **Proposed fix:** Give submitExam() the answers that were graded, and switch the fields off while the tests run. Add a check.

#### PO-R7-2: Two places still say that a clock is running when the time is over (also QA)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, the note `both`; components/Today.tsx, section #exam
- **Steps:**
  - Case 1: Have two foundation evaluations, begun 26 hours and one minute ago. Open /lessons/0/evaluation. The old one is submitted at once.
  - Case 2: Open Today with 12 seconds left in an evaluation, and wait 16 seconds.
- **Expected:** Only a running evaluation is said to have a running clock.
- **Actual:** Case 1: above "Mark your explanations" it says "Both clocks are running." It also gives only the time of day, although the evaluation began the day before. Case 2: Today still says "Its clock is running."
- **Cause:** The note doesn't use examStage(). Today works out the stage only when it is drawn.
- **Proposed fix:** Use examStage() for both evaluations in the note, and add the date. Draw Today again when the time ends.

#### QA-R7-3: No test notices when the messages about another device are shown to everyone

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, submittedTwice, evaluationsOnTwoDevices and oldEvaluation; tests/stored.test.ts
- **Steps:** In a copy, set the mark in receive() for every result, show the sentence about two submissions whenever sentAt is above 0, and use "running" for every evaluation in both panels of the evaluation page. Build it. Run the unit tests and the journeys projectsAndEvaluation, twoEvaluations, evaluationsOnTwoDevices, submittedTwice and oldEvaluation.
- **Expected:** Something fails.
- **Actual:** 122 of 122 unit tests and all 44 checks pass. On this copy, a learner with one device sees both false messages.
- **Also:** Three single changes to lib/stored.ts pass every unit test: leaving result.at out of changedAt, comparing replaced results by their total only, and ignoring refused events in merge().
- **Cause:** The checks look for the messages only where they belong. That is also why QA-R7-2 and BA-R7-1 went unnoticed.
- **Proposed fix:** Check that the first device, and a learner with one device, see neither message, also after a reload. Check the text of the panel on the other lesson's page. Add unit tests for the three changes.

#### AR-R7-2: The download dates every submission in the year 255422 (also QA)

**Severity:** minor. **Status:** fixed.

- **Where:** lib/server/sync.ts, everything(); lib/stored.ts, submission()
- **Steps:** Submit an evaluation while signed in, and open /api/export.
- **Expected:** The time at which it was submitted.
- **Actual:** `exam:0:<start>/submitted` has the time "+255422-12-06T22:53:30.464Z". The cleared draft keeps such a date.
- **Cause:** The time is stored backwards (8e15 − time), and everything() prints it as it stands.
- **Proposed fix:** Turn the time of these keys back in everything(), with a function that stands next to submission().

### Decisions in the fourth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| QA-R7-1, major for QA | Raised to critical. Work is lost for good and without a warning, which is this team's definition, and the page says that the learner wrote nothing. It is right that late answers don't count. Deleting them unseen is not. QA-R6-1 stayed major because the explanations were kept and the code was in the attempts. Here neither is, unless the code was run. QA tested text in the foundation lesson. I also lost code that was only typed, in Lesson 1 |
| AR-R7-1, reported only by the architect | Confirmed as major, with a number of its own, because the steps of QA-R6-1 now work. It isn't critical: A's submission stays in the database |
| QA-R7-2: major for the business analyst and QA, minor for the product owner and the architect | Major. The score on the page is right, but the learner is told that it doesn't count, on every device and for good. It also sets off the repair for a lost database |
| Is QA-R6-2 fixed? QA says no, the other three say yes | Fixed. The device whose result was replaced now says why |
| Is BA-R6-3 fixed? QA says no, the other three say yes | Fixed. Its steps name Today and the other lesson's page, and both are right now. The rest is PO-R7-2 |
| PO-R7-1, reported only by the product owner | Confirmed. It is the same sentence as in QA-R7-2, but the cause is another one: on B it stands in the right place and gives a wrong reason |
| Browser checks that timed out for the product owner, the architect and QA | Not a defect. The shared machine had a load of about 30 to 60, and the checks passed for them in calmer runs. In my run, all 196 passed at once |

### Coverage in the fourth retest

The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys, requirement drift, mock data leakage, data simulation is admitted, end-to-end | Business analyst | PASS | No content file changed. Read all lesson text and recomputed the numbers. Lead: also read all of it, and found nothing new |
| Requirements traced to evidence, business logic, incomplete implementation | Business analyst | FAIL | QA-R7-2, BA-R7-3, BA-R7-4. Lead: also QA-R7-1 and AR-R7-1 |
| Depth and practical value | Product owner | PASS | Read the lesson, except the last lines of the extra practice |
| UI, navigation, responsive | Product owner | PASS | 12 pages and the evaluation's states from 320 to 1280 pixels |
| Wording and clarity, UX | Product owner | FAIL | QA-R7-2, PO-R7-1, BA-R7-1, PO-R7-2 |
| Accessibility | Product owner | PASS | axe: only the two known items. No screen reader |
| Compatibility | Product owner | PASS | Firefox and WebKit. Lead: same result. Safari not tested |
| API, database, integration, security | Architect | PASS | Four submissions at once for each of 30 learners: the earliest was kept 30 times. Bad times get 400. PostgreSQL not tested |
| Performance, load | Architect | PASS | 120 of 120 syncs answered at the same moment, 95% within 1.2 s on a busy machine |
| Reliability, recovery | Architect | PASS | Killed during saves: 619 of 619 confirmed submissions were kept |
| Stress | Architect | NOT TESTED | Not repeated. It passed in the audit, and the server code didn't change |
| State management, concurrency, data lifecycle, silent failures | Architect | FAIL | AR-R7-1, QA-R7-2, BA-R7-1, BA-R7-3, AR-R7-2. Lead: also QA-R7-1 |
| Deployment, dependencies, duplicate or dead code, hardcoded values, architecture, technical debt | Architect | PASS | Read the whole diff. A copy builds and starts. The public site was not tested |
| Functional, fake functionality | QA | PASS | All journeys pass, and the data is in the browser and in the download |
| Negative, boundary, exploratory | QA | FAIL | QA-R7-1, BA-R7-1 |
| Regression, broken integrations, false success messages | QA | FAIL | QA-R7-2, BA-R7-1, AR-R7-2 |
| Exercise tests accept right answers and refuse wrong ones, test bias | QA | PASS | Five more right versions pass, nine wrong ones fail, and all 316 mistakes are caught |
| False test coverage, mutation testing | QA | FAIL | QA-R7-3. 10 of 15 changes were caught. Lead: 5 of 8 single changes caught |

### Requirement traceability in the fourth retest

| Requirement in docs/PLAN.md | Result now |
|---|---|
| Evaluation: 60 minutes, two versions, unseen | Partly met: on one device it works. On two devices, QA-R7-1, AR-R7-1 and QA-R7-2 |
| Lesson 1 keeps its number and its saved work | Partly met: QA-R7-1 can delete late answers of a Lesson 1 evaluation. All other saved work is unharmed |

All other requirements are met, as before.

## Round 4: fifth retest

2026-12-23, on commit b40a58e, which holds the fixes for the fourth retest. **Verdict: FAIL.** One major and eight minor defects are open, all of them new in this report. No critical defect is open.

**All 11 defects of the fourth retest are fixed.** Their own steps now work, or can't happen any more because the page refuses them. The other 69 were fixed before, and no reviewer saw one come back. The four reviewers reported 19 findings, which are 9 defects after merging. I reproduced all 9.

| Check | My result |
|---|---|
| Type check and unit tests | Clean, and 124 of 124 |
| Content check | 87 exercises, 316 deliberate mistakes, 207 right answers in other words, 31 partly written versions, 0 problems |
| Browser check, Chromium | 203 of 203 in one full run |
| Main path in Firefox 162 and WebKit | All checks passed, one after the other. In both, 44 foundation solutions and 43 from Lesson 1 pass |

The special questions about the simpler design:

| Question | Result |
|---|---|
| Do evaluations in progress from before survive? | Yes. In both lessons, four older formats kept their text, options, code and marks, could be finished, and stayed finished after a reload |
| Two tabs in one browser | No answer is lost, also when the time runs out in both |
| Two devices | No answer is lost. What isn't part of the submission is shown after the submission and after the result, and is in /api/export |
| Does the first submission count? | Yes, when the second device was offline before it submitted or finished. One gap is left, one request long (BA-R8-2) |
| Lesson 1 and saved work | Unharmed. No content file changed, and its journey passes. Its evaluation uses the same page, so BA-R8-1 is there too |

### What has to happen before a PASS after the fifth retest

**An evaluation is submitted when its time runs out, also when Python couldn't load at first** (BA-R8-1). Either the page tries again, or the learner can press Submit, as the page says. A browser check should cover it.

The eight minor defects don't block a PASS.

### How the 11 defects of the fourth retest were checked

All of this is the lead's own evidence.

| Defect | Status | Evidence |
|---|---|---|
| QA-R7-1 | Fixed | Its steps in both lessons. B shows "Not part of what you submitted" with the text and the typed code, also after the result and a reload. /api/export holds both. In the second case, B can't submit offline any more |
| AR-R7-1 | Fixed | Its steps in both lessons. B offline: "To submit them, this page needs a connection.", and there is no "See my result". After reconnecting, B quotes A's text |
| QA-R7-2 | Fixed | B can't finish offline. After a reload, A has no sentence about a replaced result. There is no `$replaced` key in either browser or in the export, and the resends counter stays at 0 |
| PO-R7-1 | Fixed | The sentence now says "The other result was saved first". The browser check for it passes, and it fails in a copy that always shows the sentence |
| BA-R7-1 | Fixed | Both cases. No sentence about a second submission on A, or in either tab of a guest. Two other sentences are AR-R8-1 and PO-R8-1 |
| BA-R7-2 | Fixed | B's page was closed and opened again. It quotes A's texts and lists "B long" and "B two" as not submitted |
| BA-R7-3 | Fixed | A is asked about 2 explanations without marks, and gets 0% for Explain. Without the new rule for marks, two unit tests fail |
| BA-R7-4 | Fixed | During the hidden tests, the text field and the options refuse clicks. The quote stays "before" |
| PO-R7-2 | Fixed | Case 1: "This one began on December 22 … The other one, begun on December 23 …, is kept and comes next. It is still open, and its clock is running." Case 2: Today changes by itself to "is over" |
| QA-R7-3 | Fixed | In a built copy, showing either message to everyone fails a browser check. Leaving result.at out of changedAt fails a unit test. Architect and product owner: so does ignoring refused events in merge(). The stage texts are still not covered, which is now part of QA-R8-1 |
| AR-R7-2 | Fixed | /api/export gives the submission the time 2026-12-23T16:28:03.990Z |

### Fifth retest, major (1)

#### BA-R8-1: When time runs out and Python can't load, the page says "Submit again", but Submit is switched off (also PO, AR, QA)

**Severity:** major. **Status:** fixed.

- **Where:** components/Evaluation.tsx, `disabled={busy || expired}` on Submit, and the two effects for `expired`
- **Steps:**
  1. As a guest, start the foundation evaluation and write an explanation. Don't press Run, so that Python isn't loaded.
  2. Go offline and let the 60 minutes run out.
  3. Go online again and wait 40 seconds.
- **Expected:** The start page promises that "your work is submitted when time runs out". So the page tries again, or the learner can press Submit.
- **Actual:** "Python could not start here. (the worker did not load) Your answers are saved. Submit again." Submit is switched off, nothing can be changed, and nothing is tried again. Only a reload submits the work, and the page doesn't say so. No answer is lost.
- **Also:** It is the same for someone who is signed in and online, if only the Python files fail to load.
- **Cause:** b40a58e added `|| expired` to the button. The retry every 5 seconds runs only when there is no connection to the database. When Python fails, the page sets `problem` and not `offline`.
- **Proposed fix:** Use `disabled={busy || (expired && !problem)}`. Better, also try again on the same timer while time is over and `problem` is set. Add a browser check that blocks Python while the time runs out and then allows it.

### Fifth retest, minor (8)

#### BA-R8-2: If the connection drops while a submission is being saved, a later one is graded, and the page says that it doesn't count (also AR)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, submit(), the syncNow() after submitExam(); lib/stored.ts, leftOut()
- **Steps:**
  1. Open one evaluation on A and B, signed in to one account. On A, write both explanations.
  2. Let A's requests fail from the one that carries the submission. Submit on A. It shows "Mark your explanations".
  3. On B, rewrite both explanations, choose the five right options, submit, tick all points and finish. Connect A.
- **Expected:** The first submission counts, or A isn't told that it was submitted. The panel names what was not graded.
- **Actual:** B's result counts, with 100% for Explain and Questions. On both devices, the panel "Not part of what you submitted" then says that exactly these answers don't count: B's two texts and "5 chosen options were different." A's own submission isn't shown. It is still in /api/export.
- **Cause:** The connection is checked before the submission is stored, but nobody waits for it to reach the database. leftOut() compares with the earliest submission, and not with the one that the result was made from.
- **Proposed fix:** After submitExam(), wait for connected(), and show the marking page only once the submission is in the database. In leftOut(), compare with the submission that belongs to the score's `at`.

#### BA-R8-3: The page says "Running the hidden tests…" while it only looks for a connection (also PO, AR, QA)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, submit() with setBusy(true) before connected(), and the text for `busy`
- **Steps:** Sign in, start an evaluation, go offline and let the time run out. Watch the messages for 30 seconds.
- **Expected:** Only the message that the page is waiting for a connection.
- **Actual:** "Running the hidden tests…" appears six times in 30 seconds. No test runs. The text is in an aria-live region, so a screen reader may read it out each time. No screen reader was used.
- **Cause:** `busy` stands for the connection check and for the tests, and the page tries again every 5 seconds.
- **Proposed fix:** Show the text only once connected() has succeeded.

#### BA-R8-4: Nothing says beforehand that an evaluation needs a connection (also AR)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, the list under "Before you start"; README.md, "Accounts and data"; docs/PLAN.md; the comment in receive() in lib/stored.ts
- **Steps:** Search these places for "connection" and "offline".
- **Expected:** Someone who is signed in reads the rule before starting, and a developer finds it in the README.
- **Actual:** The list promises only that "your work is submitted when time runs out". The README says "A copy in the browser keeps the site working offline." The rule appears after Submit was pressed. The comment in receive() still explains two devices that finished "without a connection".
- **Cause:** b40a58e changed the behaviour and not these texts.
- **Proposed fix:** Add to the list, for signed-in learners: "You need a connection to submit and to see your result. Without one, your answers wait in this browser." Add one sentence to the README, and correct the comment.

#### PO-R8-1: A second tab says that the evaluation "was finished on another device" (also QA)

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, the sentence for doneElsewhere
- **Steps:** As a guest, open one evaluation in two tabs. Submit and finish it in the first. Look at the second.
- **Expected:** A true sentence. A guest has only one browser.
- **Actual:** "This evaluation was finished on another device. This is its result."
- **Cause:** The page knows only that it didn't finish the evaluation itself. The sentence is older than b40a58e.
- **Proposed fix:** Write "in another window or on another device", and adjust the checks that look for the old text.

#### PO-R8-2: A long web address in an explanation makes the marking page scroll sideways on a phone

**Severity:** minor. **Status:** fixed.

- **Where:** app/globals.css, blockquote
- **Steps:** At 320 pixels, submit an evaluation whose first explanation is "See https://platform.example.com/docs/en/build-with-models/context-windows".
- **Expected:** The text wraps.
- **Actual:** The page is 76 pixels wider than the window.
- **Cause:** blockquote has no overflow-wrap. This is older than b40a58e, and the new panel uses the same element.
- **Proposed fix:** Add `overflow-wrap: anywhere` to blockquote.

#### AR-R8-1: After signing out in another tab, the page says "You finished this evaluation in two places"

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, `p.finished.get(recorded.id)?.total !== recorded.total`
- **Steps:** Sign in, finish an evaluation and leave its result open. Open Account in a second tab and press Sign out. Look at the first tab.
- **Expected:** The start page of the evaluation, without this sentence.
- **Actual:** "You finished this evaluation in two places. The other result was saved first, so that one counts and not the one that you saw here." There is only one result.
- **Cause:** After signing out there is no result in the browser, and "no result" isn't equal to the total.
- **Proposed fix:** Show the sentence only when there is another result with a different total. Add a check.

#### AR-R8-2: Marks that change while "See my result" is waiting are ignored

**Severity:** minor. **Status:** fixed.

- **Where:** components/Evaluation.tsx, finish(), the second connected()
- **Steps:** Submit two explanations and tick all points. Delay each /api/sync by 3 seconds. Press "See my result". When the button is active again, after about 3 seconds, untick all points.
- **Expected:** The marks can't be changed, or the ones on the page count.
- **Actual:** The page shows 0 ticks, and the result gives 100% for Explain.
- **Cause:** The marks are read before the second connection check, and nothing is switched off during that check.
- **Proposed fix:** Keep `busy` set until the end, and make the marks inert meanwhile.

#### QA-R8-1: No test notices when parts of the connection rule or of the stage texts are undone (also BA)

**Severity:** minor. **Status:** fixed.

- **Where:** scripts/check-browser.mjs, submittedTwice, evaluationsOnTwoDevices, twoEvaluations and oldEvaluation
- **Steps:** Build a copy with one of these changes at a time. Run projectsAndEvaluation, twoEvaluations, evaluationsOnTwoDevices, submittedTwice and oldEvaluation.
  1. A guest also needs a connection.
  2. submit() doesn't check the connection again after the hidden tests.
  3. finish() doesn't check it a second time.
  4. All three stage texts on the evaluation page always say "its clock is running".
  5. Today isn't drawn again when the time ends.
- **Expected:** At least one check fails for each change.
- **Actual:** All 51 checks pass for each. In the copy, an offline guest can't submit (1), a device that goes offline during the tests still submits (2), and Today still says "Its clock is running" after the end (5).
- **Cause:** The checks take the connection away only before Submit, and only from someone who is signed in. The stage is checked only where "running" is right.
- **Proposed fix:** Add checks: a guest submits and finishes offline, a signed-in learner loses the connection during the hidden tests, the page names an evaluation that is over, and Today stays open while the time ends.

### Decisions in the fifth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| BA-R8-1: major for three reviewers, minor for QA | Major. The learner is stuck and is told to press a button that is switched off, and the promise to submit when time runs out isn't kept. It isn't critical: nothing is lost, and a reload helps |
| BA-R8-2, the same outcome as AR-R7-1, which was major | Minor. It needs a connection that drops during one single request, and a second device that submits after that. A's submission is kept in the record |
| Is QA-R7-3 fixed? The business analyst says no, the other three say yes | Fixed. Its title and its steps are about the messages, and those are covered now. The business analyst is right that the stage texts aren't. I confirmed that and put it into QA-R8-1, so that one defect holds all the missing checks |
| Browser checks that timed out for the business analyst, the architect and QA | Not a defect. The shared machine had a load of about 20 to 60. On the calm machine, all 203 passed in one run |

### Coverage in the fifth retest

The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys, end-to-end, mock data leakage, data simulation is admitted | Business analyst | PASS | No content file changed. Read the lesson and recomputed its examples. Lead: read all lesson texts too, and found nothing new |
| Requirements traced to evidence, business logic, requirement drift, incomplete implementation | Business analyst | FAIL | BA-R8-1, BA-R8-2, BA-R8-4 |
| Depth and practical value | Product owner | PASS | Read the lesson, but not the test harness or the simulated model |
| UI, navigation | Product owner | PASS | Marking, result and time-over states, Back and Forward, reloads |
| Wording and clarity, UX | Product owner | FAIL | BA-R8-1, BA-R8-3, PO-R8-1 |
| Responsive | Product owner | FAIL | PO-R8-2. Otherwise no sideways scrolling on 12 pages from 320 to 1280 pixels |
| Accessibility | Product owner | FAIL | BA-R8-3. axe: only the two known items. No screen reader |
| Compatibility | Product owner | PASS | Firefox and WebKit. Lead: same result. Safari not tested |
| API, database, integration, security | Architect | PASS | Four submissions at once for each of 30 learners: the earliest was kept 30 times. Bad times get 400. PostgreSQL not tested |
| Performance, load | Architect | PASS | 120 of 120 syncs answered at the same moment, 95% within 0.6 s |
| Recovery, deployment, data lifecycle | Architect | PASS | Killed during saves: 420 of 420 confirmed submissions were kept. A copy builds and starts. The public site was not tested |
| Stress | Architect | NOT TESTED | Not repeated. It passed in the audit, and the saving code on the server didn't change |
| State management, concurrency, reliability, silent failures | Architect | FAIL | BA-R8-1, BA-R8-2, BA-R8-3, AR-R8-1, AR-R8-2 |
| Duplicate or dead code, hardcoded values, architecture, dependencies | Architect | PASS | Read the whole diff. The design is simpler than before |
| Technical debt | Architect | FAIL | BA-R8-4 |
| Functional, boundary, fake functionality, broken integrations | QA | PASS | All journeys pass. Time running out while signed out or in two tabs, and a connection lost during the tests, lose nothing |
| Negative, exploratory, regression, false success messages | QA | FAIL | BA-R8-1, BA-R8-3, PO-R8-1 |
| Exercise tests accept right answers and refuse wrong ones, test bias | QA | PASS | Three more right versions pass, eleven wrong ones fail, and all 316 mistakes are caught |
| False test coverage, mutation testing | QA | FAIL | QA-R8-1. In the browser, 6 of 15 changes were caught, and 9 of 11 in the unit tests |

### Requirement traceability in the fifth retest

| Requirement in docs/PLAN.md | Result now |
|---|---|
| Evaluation: 60 minutes, two versions, unseen | Partly met: it isn't submitted at the end of the time if Python can't load then (BA-R8-1) |
| Lesson 1 keeps its number and its saved work | Met. Nothing of an evaluation is deleted any more |

All other requirements are met, as before.

## Round 4: sixth retest

2026-12-23, on commit 2f9271c, which holds the fixes for the fifth retest. **Verdict: PASS.** No critical or major defect is open. Six minor defects are open, all of them new in this report.

**All 9 defects of the fifth retest are fixed.** Their own steps now work. The other 80 were fixed before, and no reviewer saw one come back. The four reviewers reported 11 findings, which are 6 defects after merging. I reproduced all 6.

| Check | My result |
|---|---|
| Type check and unit tests | Clean, and 124 of 124 |
| Content check | 87 exercises, 316 deliberate mistakes, 207 right answers in other words, 31 partly written versions, 0 problems |
| Browser check, Chromium, built-in database | 218 of 218 in one full run |
| Browser check, Chromium, PostgreSQL 16 | 218 of 218 in one full run. This is the first time in this review that a real PostgreSQL server was used |
| Main path in Firefox 162 and WebKit | All checks passed, one after the other. In both, 44 foundation solutions and 43 from Lesson 1 pass |

The special questions:

| Question | Result |
|---|---|
| Do evaluations in progress from before survive? | Yes. Five older formats in both lessons kept their text and options, could be finished, and stayed finished after a reload, with no false message |
| Two tabs in one browser | No answer is lost. Text typed in either tab was submitted |
| Two devices, with a connection that drops during the submission | No answer is lost. In all three cases, /api/export holds all four texts. Two sentences about it are false: BA-R9-1 and BA-R9-2 |
| Is it submitted when time runs out? | Yes, in both lessons, also when Python loads late or the connection comes back late |
| Lesson 1 and saved work | Unharmed. No content file and no server file changed, and its journey passes. Its evaluation uses the same page, so the six minor defects are there too |

### Why this is a PASS

The condition from the fifth retest is met: an evaluation is submitted when its time runs out, also when Python couldn't load at first (BA-R8-1), and a browser check covers it. None of the six open defects loses an answer, changes a score or blocks finishing. They are five messages that are missing, stale or not quite true in rare situations, and one missing check. They should still be fixed.

### How the 9 defects of the fifth retest were checked

All of this is the lead's own evidence.

| Defect | Status | Evidence |
|---|---|---|
| BA-R8-1 | Fixed | In both lessons, as a guest without a connection and signed in with only Python blocked: "Time is over. Waiting to submit" and "This page keeps trying to submit them." Once Python could load, the marking page came by itself and quoted the text |
| BA-R8-2 | Fixed | Its steps. A stays on "Saving what you submitted", without "See my result". After B finished and A reconnected, A's panel lists A's two texts and not B's graded ones. A false count of options is left: BA-R9-2 |
| BA-R8-3 | Fixed | Every message was recorded over 8 tries without a connection. Only "The database can't be reached…" appeared. The first check of the connection now has no text at all: PO-R9-1 |
| BA-R8-4 | Fixed | The start page says it to someone who is signed in, and not to a guest. The README has the exception, and the comment in receive() is corrected. docs/PLAN.md never mentioned working offline, so nothing there is wrong |
| PO-R8-1 | Fixed | The second tab says "finished in another window or on another device". The first says nothing |
| PO-R8-2 | Fixed | At 320 pixels with the address from the report, the page is 320 pixels wide |
| AR-R8-1 | Fixed | After signing out in a second tab, the first shows "Before you start" and neither sentence |
| AR-R8-2 | Fixed | With each sync delayed by 3 seconds, 20 of 20 attempts to untick were refused. Explain is 100%, as ticked |
| QA-R8-1 | Fixed | In a built copy, each of the five changes now fails a check of its own. Without a change, the same journeys pass |

### Sixth retest, minor (6)

#### BA-R9-1: "Saving what you submitted" says that another device's submission will count, but the first one still wins

**Severity:** minor. **Status:** open.

- **Where:** components/Evaluation.tsx, the sentence under "Saving what you submitted"
- **Steps:**
  1. Open one evaluation on A and B, signed in to one account. On A, write both explanations.
  2. Let A's requests fail from the one that carries the submission. Submit on A.
  3. On B, write other explanations, submit and tick all points. Don't press "See my result". Connect A and wait half a minute.
- **Expected:** What the page on A says: "If this evaluation is submitted on another device before that, the result there counts." So B's submission counts.
- **Actual:** A's counts, on both devices. B's marking page changes to A's texts with 0 ticks, and B's texts move to "Not part of what you submitted". No text is lost.
- **Cause:** The database keeps the earliest submission. Another device's counts only when its result was already recorded.
- **Proposed fix:** Write "If this evaluation is finished on another device before that, the result there counts."

#### BA-R9-2: "Not part of what you submitted" counts options that nobody chose, and shows starter code that nobody wrote

**Severity:** minor. **Status:** open.

- **Where:** lib/stored.ts, leftOut(), when `swap` is true
- **Steps:**
  1. As in BA-R9-1, but on A write only the explanations: choose no option and leave the code alone.
  2. On B, rewrite both explanations and choose the five right options. In a second try, type a line into the Build code instead. Submit, tick all points and press "See my result".
  3. Connect A and read the panel on A.
- **Expected:** Only A's two explanations.
- **Actual:** First try: also "5 chosen options were different." A chose none, and B's five were graded with 100% for Questions. Second try: also "Code: Build", with the untouched starter code.
- **Cause:** With `swap`, the texts and the code come from the stored submission, but the options are still counted from the drafts. A submission always holds the code of both tasks, also when it is only the starter.
- **Proposed fix:** With `swap`, count an option only if the stored submission has a value for it. Leave out code that equals the starter. Add a unit test with a submission that has no options and only starter code.

#### PO-R9-1: After Submit or "See my result" on a slow connection, the page says nothing for up to 15 seconds (also AR)

**Severity:** minor. **Status:** open.

- **Where:** components/Evaluation.tsx, submit() between setBusy(true) and setTesting(true), and finish()
- **Steps:** Sign in, start an evaluation and write an explanation. Delay each /api/sync by 8 seconds and press Submit. Then, on "Mark your explanations", let /api/sync never answer and press "See my result".
- **Expected:** The page says at once what it is doing. The start button does: "Checking your other devices…".
- **Actual:** The button is switched off and the form refuses clicks, without a word: for 8.1 seconds after Submit, and for 15.1 seconds after "See my result". The aria-live region is empty too. No answer is lost.
- **Cause:** The fix for BA-R8-3 took the wrong text away from the connection check and put nothing in its place. "See my result" never had one.
- **Proposed fix:** While `busy && !testing && !expired`, show "Checking your connection…" in the aria-live region, and the same on the marking page. Not when time is over, so that the retry doesn't repeat it.

#### PO-R9-2: A new evaluation starts with the Python error of the one before (also AR, QA)

**Severity:** minor. **Status:** open.

- **Where:** components/Evaluation.tsx, the state `problem`
- **Steps:**
  1. As a guest, open one evaluation in two tabs. In the first, block /py-worker.mjs and press Submit.
  2. In the second, submit and finish.
  3. Unblock Python. In the first, press "Start the other version".
- **Expected:** The new evaluation starts without a message.
- **Actual:** With 59:58 left it says "Python could not start here. (the worker did not load) Your answers are saved. Submit again." Nothing was submitted in it. The message goes away when Submit is pressed.
- **Cause:** `problem` belongs to the page and not to one evaluation. Read in the code: b40a58e had this too.
- **Proposed fix:** Clear `problem` in start(), or keep the evaluation's key with it, as `causesOf` does.

#### AR-R9-1: After a reload, "Saving what you submitted" doesn't say why it waits (also QA)

**Severity:** minor. **Status:** open.

- **Where:** components/Evaluation.tsx, the page "Saving what you submitted" and the state `offline`
- **Steps:** Sign in, start an evaluation and write an explanation. Let the session end with the request that carries the submission, and press Submit. Reload the page and wait 20 seconds. Do the same with a connection that fails.
- **Expected:** The page keeps the reason that it showed before the reload: "You have been signed out. Sign in to go on.", or "The database can't be reached."
- **Actual:** Only "You can mark your explanations as soon as it is saved…", with no reason and no link in the page. Only the header says "Sign in again" or "not synced". No answer is lost: after signing in, or with a connection, the marking page quotes the text.
- **Cause:** Only submit() and finish() set `offline`, and neither runs on this page after a reload.
- **Proposed fix:** On this page, take the reason from useSyncStatus(), which is already read. Add a reload to the browser check.

#### QA-R9-1: No test notices when answers can still be changed after the time is over

**Severity:** minor. **Status:** open.

- **Where:** scripts/check-browser.mjs, guestEvaluation; components/Evaluation.tsx, `inert={busy || expired}`
- **Steps:** In a copy, change it to `inert={busy}`, build it and run all 21 journeys. Then block Python, let the time run out, type into the first explanation and unblock Python.
- **Expected:** At least one check fails.
- **Actual:** All of them pass. In the copy, the late text is submitted: "in time LATE". The real page refuses it, so only the check is missing.
- **Cause:** The checks look at `inert` only while the tests run or the result is asked for.
- **Proposed fix:** In guestEvaluation, while the page says "Waiting to submit", check that `#explain-0` is inside `[inert]`.

### Decisions in the sixth retest

No finding was rejected.

| Finding | Decision |
|---|---|
| BA-R9-1 is a false sentence. Is it major? | Minor. It needs a connection that drops during one request, and a second device that submits but doesn't finish. Nothing is lost, and the page shows which texts count |
| AR-R9-1: the page never moves on until the learner signs in. Is that "stuck"? | Minor. The header on the same page says "Sign in again", and the page before the reload gave the reason |
| Is BA-R8-2 fixed, although its panel still has a false line? | Fixed. Its steps now give the right texts. What is left has a different cause and is BA-R9-2 |
| Timeouts for all four reviewers when they ran every journey at once | Not a defect. The shared machine had a load of about 74 to over 100. On the calm machine all 218 passed in one run, twice |
| QA stopped one of the architect's browser runs by mistake and reported it | It has no effect on the result. The architect repeated the journeys, and my two full runs are separate |

### Coverage in the sixth retest

The evidence is the named reviewer's, unless it says "Lead".

| Area | Reviewer | Status | Evidence |
|---|---|---|---|
| Facts and answer keys, end-to-end, requirement drift, mock data leakage, data simulation is admitted, incomplete implementation | Business analyst | PASS | No content file changed. Recomputed the lesson's examples. Lead: read the lesson texts and support files too, but not each exercise's code, and found nothing new |
| Requirements traced to evidence | Business analyst | PASS | Submitted at the end of the time, also when Python loads late |
| Business logic | Business analyst | FAIL | BA-R9-1, BA-R9-2. Scores and the first submission are right |
| Depth and practical value, UI, navigation, responsive, compatibility | Product owner | PASS | 16 pages and six evaluation states at 320, 768 and 1280 pixels. Safari itself not tested |
| Wording and clarity, UX | Product owner | FAIL | PO-R9-1, PO-R9-2 |
| Accessibility | Product owner | PASS | axe: only the two known items. No screen reader |
| API, database, security, performance, load | Architect | PASS | The earliest of four submissions at once was kept for 30 of 30 learners. Bad input is refused. Lead: the same on PostgreSQL 16, with 120 of 120 syncs at once, 95% within 0.4 s |
| Recovery and reliability | Architect | PASS | Killed three times during submissions: 76 confirmed, 0 missing. Lead: stopped PostgreSQL during an evaluation. The page said so, and after the restart it was submitted with the text written meanwhile |
| Deployment | Architect | PASS | A copy builds and starts. The public site was not tested |
| Stress | Architect | NOT TESTED | Not repeated. It passed in the audit, and the saving code on the server didn't change in this commit |
| State management, silent failures | Architect | FAIL | AR-R9-1, PO-R9-1, PO-R9-2. No answer was lost in any test |
| Architecture, duplicate and dead code, hardcoded values, dependencies | Architect | PASS | Read the whole diff |
| Functional, boundary, regression, fake functionality, false success messages, broken integrations | QA | PASS | Every journey passes. Both devices edited one answer, and the latest edit won, as designed |
| Exercise tests accept right answers and refuse wrong ones, test bias | QA | PASS | Four more right versions pass, five wrong ones fail, and all 316 mistakes are caught |
| Negative, exploratory | QA | FAIL | PO-R9-2, AR-R9-1 |
| False test coverage, mutation testing | QA | FAIL | QA-R9-1. In the browser, 12 of 13 changes were caught, and 4 of 4 in the unit tests. Lead: the one that was missed passes all 21 journeys |

### Requirement traceability in the sixth retest

| Requirement in docs/PLAN.md | Result now |
|---|---|
| Evaluation: 60 minutes, two versions, unseen | Met |
| Lesson 1 keeps its number and its saved work | Met |

All other requirements are met, as before.
