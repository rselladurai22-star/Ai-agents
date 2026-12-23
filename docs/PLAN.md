# Agentic AI Engineer: course website plan

Status: steps 1 to 3 of section 8 (Lesson 1, accounts and spaced reviews, adaptation) are built for F1, the short tour *How AI models work* and Lesson 1, and automatically tested. They still need a trial by a real learner.

## 1. What we are building

A website that takes a working software developer from no AI experience to being able to build, debug, evaluate and run agentic AI systems independently. It chooses each day's work from what the learner has shown they can do.

**The test of success:** weeks after a lesson, the learner can solve a problem they have not seen before, without help.

**What it cannot promise:** simulated incidents build real skill, but they do not replace running a system with real users. The course ends at "can do the job independently"; expertise continues after it.

## 2. Assumptions

| Topic | Assumed choice | Why |
|---|---|---|
| Learner | Developer who knows Git, APIs, SQL and testing | Basic programming is skipped |
| Exercise language | Python | Most AI tooling and examples use it |
| First users | You, then a small pilot group | Prove that people learn before scaling |
| Depth | About 10 hours per lesson and 30 per stage finish, roughly 680 hours in total. The foundation track is extra: F1 takes 10 hours, and the length of F2 to F18 isn't agreed yet | Deep, practical lessons with several projects each |
| Pace | About 62 weeks at 11 hours a week, or 34 weeks at 20, without the foundation track | Planning estimate; the diagnostic can shorten it. The earlier 28 weeks no longer fits this depth |
| Frameworks | Direct APIs first, frameworks from Stage 4 | You can debug a framework once you know what it hides |

## 3. Curriculum

This merges your 25-module syllabus into a foundation lesson, a foundation track of 18 lessons, six stages and 48 lessons. The skill list and prerequisites are fixed and human-reviewed; AI personalises within them.

### Start here: AI foundations (1 lesson)
0. How AI models work

For developers without any knowledge of AI. It assumes some Python, averages and square roots. Any other mathematics is explained when it is needed. Who can already explain tokens, temperature and context windows may go straight to Lesson 1.

| Section | The learner builds | And can then explain |
|---|---|---|
| Learning from examples | A program that finds a rule by itself | Training and use, and why a model is tested on examples it hasn't seen |
| Text becomes numbers | A small tokenizer | Tokens, their cost, and why letters are hard to count |
| Predicting the next word | A model that writes from word counts | Why an answer can be fluent and false |
| Choosing the word | Softmax and sampling | Temperature, and why answers differ |
| Meaning and attention | A search by meaning, and one attention step | Embeddings and what a transformer does |
| From predictor to assistant | A chat with a limited window | Instruction training, "memory" and what gets lost |

Each idea follows the same steps: an example from everyday life, a picture to try, a small calculation with real numbers, code to complete, code alone, an optional "Go deeper", and an explanation in the learner's own words. If this works well, Lesson 1 gets the same steps.

#### The foundation track of 18 lessons

Asked for on 2026-12-23. F1 was agreed at 10 hours on the same day and is built first, so that it can be tried before the others follow. The course goes from F1 to F18, then the short tour, then Lesson 1. The lessons are called F1 to F18, so that Lesson 1 and the lessons after it keep their numbers and everybody keeps their saved work. The live foundation lesson stays as a short tour until the track covers all of it. "Reused" names its sections and tasks.

| # | Lesson | Reused from the live lesson | New |
|---|---|---|---|
| F1 | Understanding AI | The short comparison in "Learning from examples" | Most of it: the four terms with real products, where agents fit, when plain code is better |
| F2 | How machines learn | "Learning from examples": the program that learns, one training step | Features and labels; the same task solved with rules and with learning |
| F3 | Types of machine learning | Nothing | All of it, with one small program for each type |
| F4 | Data fundamentals | The leak in the debug lab; testing on unseen examples | Quality, labelling, bias, three-way splits |
| F5 | Essential maths intuition | Shares, closeness of two meanings, where the nudge comes from | Vectors and matrices, distributions, gradients in pictures and code |
| F6 | Training and evaluating models | "The model that knows the answers by heart" | Loss, optimisation, precision and recall |
| F7 | Neural networks explained | Nothing | All of it: a small network built by hand, and what backpropagation does |
| F8 | Tokens and tokenisation | "Text becomes numbers", nearly complete | Output length, more languages |
| F9 | Representing meaning with embeddings | The search by meaning in "Meaning and attention" | How embeddings are learned, relationships, limits |
| F10 | Attention and transformers | The attention step in the same section | Positions, several heads, the whole architecture |
| F11 | How large language models work | "Predicting the next word"; instruction training | Pretraining and preference training in depth |
| F12 | Training vs inference | Parts of "From predictor to assistant" | One request followed from start to end; weights and context |
| F13 | Controlling model responses | "Choosing the word", nearly complete | Output limits and stop conditions |
| F14 | Context and conversational memory | "From predictor to assistant", nearly complete | More ways to manage memory |
| F15 | Capabilities and limitations | "Fluent, confident and false" | Outdated knowledge, inconsistent reasoning, bias, confidence |
| F16 | Using a model from an application | Nothing | All of it: requests, streaming, structured answers, errors, latency |
| F17 | Evaluating an AI feature | "Measure it honestly" in the projects | Test sets, repeated runs, a simple baseline |
| F18 | Privacy and responsible use | Nothing | All of it |

##### F1: Understanding AI (10 hours)

| Section | What learners build | What they understand |
|---|---|---|
| Clever without learning | A front desk made of rules, and a game player that never misses a win | AI is the wide word; what rules can and can't do |
| Machine learning finds the rule | A program that finds its own line, and an honest report on a fraud model | Examples, labels, baselines, two kinds of mistake |
| Deep learning builds in layers | A small neural network | What layers add, and why nobody can read the reasons |
| Generative AI makes something new | A picture maker, and a check for invented numbers | Why a result can be new, fitting and false |
| Agents choose the next step | The agent loop with limits and a person's yes | Workflow or agent, and who is allowed to do what |
| Choose the simplest thing that works | A cost comparison, and a chain of rule, model and person | When plain code is better |

Projects: a hotel's front desk (guided), a watch for water pumps (alone) or for cooling lorries (reserve). There are no real models in it. The parts that stand in for one say so.

F8 and F9 are swapped compared with the request, because an embedding belongs to a token.

**Overlap to settle.** F14 with Lesson 2, F16 with Lessons 1, 4 and 7, and F17 with Lesson 8. The foundation lesson explains the idea with a small example; the later lesson builds it to production standard.

### Stage 1: AI application foundations (8 lessons)
1. Turn a language model into a tool-using application
2. Tokens, context windows and cost (builds on the foundation lesson and goes deeper into cost)
3. Instructions, messages and why wording changes results
4. Structured output and validation
5. Designing tools: schemas, names, descriptions, errors
6. The agent loop: several tool calls, limits and stopping
7. Failures: timeouts, retries, refusals, wrong but fluent answers
8. First evaluation set and a logged baseline

### Stage 2: Retrieval and context (12 lessons)
9. RAG, long context, fine-tuning or a plain query: choosing
10. Extracting documents: PDF, HTML, tables, code
11. Chunking and metadata
12. Freshness, versions, conflicts and deletions
13. Keyword search and BM25
14. Embeddings and vector search
15. Hybrid search and fusion
16. Reranking and deduplication
17. Query understanding, rewriting and clarification
18. Building context within a token budget
19. Grounded answers, citations and saying "I don't know"
20. Permissions and hostile instructions inside documents

### Stage 3: Evaluation and diagnosis (7 lessons)
21. Designing evaluation sets and held-out data
22. Retrieval metrics: precision, recall, MRR, nDCG
23. Answer metrics: correctness, faithfulness, citation quality
24. LLM judges and checking them against humans
25. Variability, small samples and fair comparisons
26. Failure analysis: finding which stage broke
27. Evaluation gates in CI

### Stage 4: Agent execution (8 lessons)
28. Workflow or agent: when each is justified
29. Planning, routing and parallel lookups
30. State, branching and checkpoints
31. Resuming safely and avoiding duplicate actions
32. Human approval and guardrails
33. MCP servers and clients
34. Orchestration frameworks (LangGraph) compared with your own loop
35. Evaluating agents: tool choice, arguments, path and outcome

### Stage 5: Advanced systems (6 lessons)
36. Working context, compaction and what gets lost
37. Long-term memory: source, expiry, correction, isolation
38. SQL, API and code retrieval
39. Knowledge graphs and GraphRAG: when they earn their cost
40. Multimodal documents
41. Multiple agents: when one agent is not enough

### Stage 6: Production delivery (7 lessons)
42. Tracing and observability
43. Latency, caching and cost control
44. Security review of an agent
45. Versioning prompts, models, indexes and data
46. Releases, shadow runs and rollback
47. Incident response
48. Architecture decisions and explaining trade-offs

## 4. How a lesson works

A lesson is a small workshop of about 10 hours, not an article. It has 4–6 sections, then a lesson finish.

### Every section (about 1 hour)

| Step | Learner does | Checked by |
|---|---|---|
| Problem | Predicts what happens in a realistic situation | Prediction compared with the result |
| Under the hood | Reads how it works, following the actual data at each step | Not scored |
| Build it | Writes the code in small runnable steps | Automated tests |
| Break it | Causes a failure on purpose, reads the evidence and fixes it | Tests plus stated cause |
| Section check | 3–5 questions and one small unaided change | Tests and rubric |

### Every lesson finish (about 5 hours)

| Part | Content | Required |
|---|---|---|
| Practice set | 10–15 mixed questions and coding tasks, including earlier lessons | Yes |
| Debug lab | 2–3 broken applications, with no hint about which part failed | Yes |
| Project A: guided | Real-world brief with starter code and acceptance tests | Yes |
| Project B: independent | Different domain, requirements only, no starter code | Yes |
| Project C: reserve | Third domain, used as a replacement or an extra challenge | If needed |
| Lesson evaluation | Unseen task, explanation and debug, all without help | Yes |

### Every stage finish (about 30 hours)

| Part | Content |
|---|---|
| Two required projects | Chosen from three real-world briefs covering the whole stage |
| Change request | A new requirement or API change arrives after a project is "finished" |
| Incident | A live-style failure to diagnose from logs, traces and complaints |
| Stage evaluation | Unseen build, debugging and design defence; hidden tests and a rubric |
| Delayed check | A new problem 2–4 weeks later, before skills count as retained |

### What "deep" means: the standard every lesson must meet

A lesson is not published unless it:

1. Shows the real data (requests, responses, scores, state), not only a diagram.
2. Builds the mechanism by hand before using a library that hides it.
3. Covers at least five realistic failures, with their symptoms, causes and fixes.
4. Measures something: correctness, time, tokens or cost.
5. Compares at least two approaches and says when not to use each.
6. Includes production concerns that apply, such as retries, permissions, logging and tests.
7. Spends at least 70% of learner time on doing rather than reading.
8. Has been completed from start to finish by a reviewer who ran every piece of code.

**Question types:** recall, predict the output, explain why, compare approaches, read a trace, find the bug, fix the code, estimate the cost, choose the design, and "what changes if…".

### Projects at the end of each stage

| Stage | Project 1 | Project 2 | Project 3 |
|---|---|---|---|
| 1. Foundations | Customer support assistant with orders, refunds and policy | Expense checker that reads claims and applies rules | Meeting-to-tasks assistant with validated output |
| 2. Retrieval | Requirements assistant with outdated and conflicting documents | HR policy assistant with per-user access | Product manual troubleshooter with tables and error codes |
| 3. Evaluation | Rescue a weak assistant and prove the gain | Build an evaluation service with a CI gate | Audit an AI judge against human labels |
| 4. Agents | Test-failure investigator that survives being killed | Refund agent with human approval and no duplicate payments | Release-readiness agent using MCP tools |
| 5. Advanced | Change-impact assistant, hybrid compared with graph retrieval | Database analyst agent with restricted queries | Long-running account assistant with correctable memory |
| 6. Production | Take over and stabilise an unfamiliar, failing agent | Halve an assistant's cost without losing quality | Release a risky model change with shadow run and rollback |

Stage 6 also ends with the **capstone**: a QA knowledge and investigation assistant, delivered with an evaluation report, cost and latency report, architecture decisions and an operating guide. It is extra to the hours above, at about 40 hours.

### Stage 1 projects, lesson by lesson

| Lesson | Project A: guided | Project B: independent | Project C: reserve |
|---|---|---|---|
| 1. First tool | Order status assistant | Clinic appointment assistant | Parcel tracker |
| 2. Tokens and cost | Cost meter for a chat application | Long-report summariser within a fixed budget | Conversation trimmer that keeps key facts |
| 3. Instructions | Support reply writer with tone and policy rules | Bug report triage assistant | Release note writer |
| 4. Structured output | Invoice extractor | CV-to-profile parser | Incident email to ticket converter |
| 5. Tool design | Redesign a confusing set of calendar tools | Inventory tools with useful errors | Library booking tools |
| 6. Agent loop | Travel planner with a step limit | Log investigator using three tools | Purchase comparison agent |
| 7. Failures | Make a fragile weather assistant reliable | Payment status assistant with slow, failing services | Currency converter with stale data |
| 8. Evaluation | 20-case test set for the Lesson 1 assistant | Regression suite for the Lesson 4 extractor | Compare two prompts fairly |

The same table is written and agreed for each later stage before that stage is built.

### Lesson 1 in depth

*Turn a language model into a tool-using application*

| Section | Learner builds | Learner breaks and fixes |
|---|---|---|
| 1. What a model cannot know | A direct question about order 1042, with the raw request and response | A confident invented answer |
| 2. Describing a tool | An order-status tool definition with typed inputs | A vague description, so the tool is never chosen |
| 3. The round trip | Code that reads the tool request, runs it and returns the result | A result linked to the wrong request |
| 4. Bad inputs and missing data | Input validation and clear error results | `"ORD-1042"` sent instead of `1042`; a missing order reported as "delivered" |
| 5. Seeing and testing it | A step-by-step trace and six automated tests | A test that passes although the answer is wrong |

**Practice set, sample questions**
- *Predict:* the tool returns an empty object. What will the user probably be told?
- *Explain:* who runs the tool, the model or your code? What follows for security?
- *Read a trace:* the tool succeeded but the answer is wrong. At which step did it fail?
- *Design:* "Hi, how are you?" triggers an order lookup. Give two fixes and the drawback of each.
- *Code:* support a question about two orders at once.

**Debug lab**
1. Every order is reported as "processing", whatever the customer asks.
2. The assistant works for one question and fails on the second in the same conversation.
3. A customer can see another customer's order.

**Projects:** order status (A), clinic appointments (B), parcel tracking (C). Each must handle a valid item, a missing item, bad input, a failing service, a question that needs no tool, and another user's data.

**Lesson evaluation (60 minutes, no help)**

| Part | Weight | How it is scored |
|---|---|---|
| Add a tool to an unfamiliar assistant | 40% | Share of the hidden tests that pass |
| Diagnose a broken assistant | 25% | 70% for the hidden tests on the fix, 30% for naming the cause |
| Explain the round trip and its risks | 20% | Share of the rubric's points |
| Recall and prediction questions | 15% | Share answered correctly |

One pass rule: 80% overall, no part below 60%, and every privacy test passes. Anything missed creates targeted practice, then a different version of the evaluation.

**Returns later in:** lesson 5 (tool design), 7 (retries), 20 (permissions), 31 (duplicate actions).

## 5. How it adapts

**Evidence.** Each skill is scored separately for understanding, implementation, debugging, transfer to a new situation and retention. Every attempt also records the help used.

**Skill status**

| Status | Rule (starting values, to be tuned) |
|---|---|
| Learning | Lesson started |
| Practising | Some coding checks passed, even with help, or a debugging question answered correctly |
| Demonstrated | Project B and the lesson evaluation passed without help |
| Retained | Unfamiliar problem passed without help at least 14 days later |
| Needs review | Latest review failed or is well overdue |

**When something goes wrong**

| What we see | What happens next |
|---|---|
| Explanation wrong | Different explanation, simpler example, new check |
| Explanation right, code failing | Starter code, with help removed step by step |
| Code passes, cannot explain it | Prediction questions and a small modification |
| Project unfinished | Ask why, then choose: smaller steps, reserve project C, or resume later |
| Same skill fails twice | Go back to the weakest prerequisite |
| Setup or environment error | Setup help; no effect on the skill score |

A replacement project tests the same skills with the same acceptance criteria. Only the domain and data change.

Every suggestion gives its reason, and "Not now" hides it for three days. Today shows at most two, after reviews. Anything finished with help can be done again alone from the next day, and then counts as independent. The rules are in `lib/adapt.ts`.

**Review schedule.** 1, 3, 7, 14, then 30 days. Pass without help: move to the next interval. Pass with help: repeat the interval. Fail: return to 1 day and diagnose. Each review uses a new situation. The 1- and 3-day reviews ask two recall questions, the 7-day one asks two diagnosis questions, the 14-day one is a coding task, and the 30-day one asks two design questions. A skill's first review is due the day after its section is finished. A question counts as new again when it hasn't been seen for 60 days, so a skill can become Retained even after several misses. The rules are in `lib/learning.ts`.

**Today's session.** Due reviews first, capped at about a quarter of the session, then unfinished work, then the next section or lesson whose prerequisites are met.

These decisions use plain, testable rules rather than a model, so the site can always say why it chose something: *"You can make tool calls, but need practice handling failed ones."*

## 6. What AI generates

| Fixed and reviewed | Personalised by AI |
|---|---|
| Skills, prerequisites, objectives | Alternative explanations |
| Core explanation and worked example | Hints and feedback |
| Rubrics and acceptance criteria | Review questions in new situations |
| Lesson, stage and evaluation projects | Extra project domains, data and bug variants |

**Safety check for generated exercises:** the reference solution must pass the tests, and the broken or empty version must fail them. Anything that fails this check is discarded and a reviewed exercise is used instead.

**Grading:** tests decide whether code works. AI grades explanations against a rubric, quotes its evidence, and can be challenged by the learner. An unclear AI grade never lowers a skill on its own.

## 7. Technical design

| Part | Choice | Reason |
|---|---|---|
| Website and API | Next.js with TypeScript | One application to build and deploy |
| Database | PostgreSQL | Relational progress data; can add vector search later |
| Lesson content | Versioned files in this repository | Reviewable and testable like code |
| Running learner code, Stages 1–3 | Python in the browser (Pyodide) | Learner code never runs on our server |
| Running larger projects, Stages 4–6 | Starter repository and local test command | Needs real services, processes and restarts |
| Model in early lessons | Simulated, scripted responses | Free, repeatable, testable; real models added from lesson 2 |
| AI features | Server-side, behind one provider interface | Protects keys, limits spend, allows switching |

**Main records:** learner, skill, prerequisite, lesson version, exercise, attempt, help used, evidence, review, project assignment, generated item. Attempts are never overwritten; skill status is calculated from them, so rules can be changed and replayed.

**Known limitation:** browser and local test results can be faked by the learner. That is acceptable for self-study, but a certificate would need server-side checking.

**Screens:** Today, Learning map, Lesson workspace, Project workspace, Debugging lab, Progress and portfolio.

## 8. Build order

| Step | Deliver | Done when |
|---|---|---|
| 1. Lesson 1 | All five sections, practice set, debug lab, three projects and evaluation | It meets the depth standard and a developer can finish it in the browser |
| 2. Memory | Accounts, saved attempts, skill status, reviews, Today screen | Simulated learners get the right review on the right day |
| 3. Adaptation | Diagnosis rules, help levels, equivalent projects | Each row of the "goes wrong" table has a passing test |
| 4. Stage 1 | Lessons 2–8, diagnostic, three stage projects, incident and stage evaluation | A learner can start at the right place and complete the stage |
| 5. AI personalisation | Generated reviews, hints, explanation grading | Generated items pass checks; grades agree with human review |
| 6. Pilot | A few developers complete Stage 1 | Unseen problems tested 2–4 weeks later |
| 7. Stages 2–6 | One stage at a time | Each stage passes the same delayed test |

Steps 1–6 are version one. Stage 2 starts only after the pilot results are reviewed.

**Not in version one:** payments, certificates, mobile apps, community features, live tutoring.

## 9. Main risks

| Risk | Response |
|---|---|
| Generated content is wrong | Reviewed core, automatic checks, a report button |
| Too much review, too little progress | Cap review time and watch the overdue count |
| Learner relies on hints | Record help; require an unaided pass |
| AI tools and libraries change | Teach principles first; pin versions; date and recheck lessons |
| Model cost grows | Simulated model, per-learner limits, reuse checked exercises |
| Writing is the largest job: 48 deep lessons and about 160 projects | Build one stage at a time; share test harnesses and simulated services between projects |
| Learner gives up on a long course | Sections of about an hour, visible progress, a usable result in every lesson |

## 10. Decisions to confirm

1. **Audience:** you first and then a small pilot *(assumed)*, or public from day one? Public adds abuse protection, privacy work and higher model spend to step 2.
2. **Exercise language:** Python only *(assumed)*, or C# as well? C# roughly doubles exercise writing and needs a different way to run code.
3. **Scope:** the full agentic engineer path *(assumed)*, with your RAG syllabus as Stages 2, 3 and part of 5?
