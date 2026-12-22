# Agentic AI Engineer: course website plan

Status: draft for agreement. Nothing is built yet.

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
| Pace | 10–12 hours a week, about 28 weeks in total | From your syllabus; the diagnostic can shorten it |
| Frameworks | Direct APIs first, frameworks from Stage 4 | You can debug a framework once you know what it hides |

## 3. Curriculum

This merges your 25-module syllabus into six stages and 48 lessons. The skill list and prerequisites are fixed and human-reviewed; AI personalises within them.

### Stage 1: AI application foundations (8 lessons)
1. Turn a language model into a tool-using application
2. Tokens, context windows and cost
3. Instructions, messages and why wording changes results
4. Structured output and validation
5. Designing tools: schemas, names, descriptions, errors
6. The agent loop: several tool calls, limits and stopping
7. Failures: timeouts, retries, refusals, wrong but fluent answers
8. First evaluation set and a logged baseline

**Milestone project:** support assistant that uses three tools and passes 20 evaluation cases.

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

**Milestone project:** requirements assistant that handles an outdated document, a conflict and a missing fact.

### Stage 3: Evaluation and diagnosis (7 lessons)
21. Designing evaluation sets and held-out data
22. Retrieval metrics: precision, recall, MRR, nDCG
23. Answer metrics: correctness, faithfulness, citation quality
24. LLM judges and checking them against humans
25. Variability, small samples and fair comparisons
26. Failure analysis: finding which stage broke
27. Evaluation gates in CI

**Milestone project:** improve a weak assistant and prove the gain on held-out cases.

### Stage 4: Agent execution (8 lessons)
28. Workflow or agent: when each is justified
29. Planning, routing and parallel lookups
30. State, branching and checkpoints
31. Resuming safely and avoiding duplicate actions
32. Human approval and guardrails
33. MCP servers and clients
34. Orchestration frameworks (LangGraph) compared with your own loop
35. Evaluating agents: tool choice, arguments, path and outcome

**Milestone project:** investigation agent that is killed halfway and resumes correctly.

### Stage 5: Advanced systems (6 lessons)
36. Working context, compaction and what gets lost
37. Long-term memory: source, expiry, correction, isolation
38. SQL, API and code retrieval
39. Knowledge graphs and GraphRAG: when they earn their cost
40. Multimodal documents
41. Multiple agents: when one agent is not enough

**Milestone project:** change-impact assistant, comparing hybrid and graph-assisted retrieval.

### Stage 6: Production delivery (7 lessons)
42. Tracing and observability
43. Latency, caching and cost control
44. Security review of an agent
45. Versioning prompts, models, indexes and data
46. Releases, shadow runs and rollback
47. Incident response
48. Architecture decisions and explaining trade-offs

**Capstone:** QA knowledge and investigation assistant, delivered with an evaluation report, cost and latency report, architecture decisions and an operating guide.

## 4. How a lesson works

| Step | Learner does | Checked by |
|---|---|---|
| Recall | Answers questions from earlier lessons | Fixed answers or rubric |
| Discover | Predicts what happens in a realistic problem | Prediction recorded, then revealed |
| Learn | Reads a short explanation and worked example | Not scored |
| Reason | Explains why, compares options | Rubric |
| Practise | Completes a small coding task | Automated tests |
| Debug | Fixes a broken implementation and names the cause | Tests plus explanation |
| Build | Finishes a mini-project | Acceptance tests |
| Reflect | States choices, limits and confidence | Compared with actual results |

**Question types:** recall, predict the output, explain why, compare approaches, find the bug, fix the code, choose the design, and "what changes if…". Questions from different topics are mixed in later sessions so the learner has to pick the approach.

**Debug challenges look like work:** a failing trace, a log extract, a user complaint or a cost spike, without being told which part is broken.

### Lesson 1 in detail

*Turn a language model into a tool-using application*

- **Recall:** none yet; three warm-up questions on APIs and JSON.
- **Discover:** a customer asks "Where is order 1042?" Predict what a model says with no access to orders.
- **Learn:** the model only *requests* a tool. Your code runs it and sends back the result.
- **Reason:** who executes the call? What if the result never goes back? Why might a confident answer still be wrong?
- **Practise:** connect the supplied model client to a simulated order-status API.
- **Debug:** the order number arrives in the wrong format, and a missing order is reported as "delivered".
- **Build:** a small order assistant covering a valid order, a missing order and a question that needs no tool.
- **Reflect:** name two requests your assistant still gets wrong.
- **Equivalent projects:** clinic appointments or parcel tracking.
- **Returns later in:** lesson 5 (tool design), 7 (retries), 20 (permissions), 31 (duplicate actions).

## 5. How it adapts

**Evidence.** Each skill is scored separately for understanding, implementation, debugging, transfer to a new situation and retention. Every attempt also records the help used.

**Skill status**

| Status | Rule (starting values, to be tuned) |
|---|---|
| Learning | Lesson started |
| Practising | Some checks passed, or passed with help |
| Demonstrated | Explain, implement and debug all passed without help |
| Retained | Unfamiliar problem passed without help at least 14 days later |
| Needs review | Latest review failed or is well overdue |

**When something goes wrong**

| What we see | What happens next |
|---|---|
| Explanation wrong | Different explanation, simpler example, new check |
| Explanation right, code failing | Starter code, with help removed step by step |
| Code passes, cannot explain it | Prediction questions and a small modification |
| Project unfinished | Ask why, then choose: smaller steps, a different domain, or resume later |
| Same skill fails twice | Go back to the weakest prerequisite |
| Setup or environment error | Setup help; no effect on the skill score |

A replacement project tests the same skills with the same acceptance criteria. Only the domain and data change.

**Review schedule.** 1, 3, 7, 14, then 30 days. Pass without help: move to the next interval. Pass with help: repeat the interval. Fail: return to 1 day and diagnose. Each review uses a new situation.

**Today's session.** Due reviews first, capped at about a quarter of the session, then unfinished work, then the next lesson whose prerequisites are met.

These decisions use plain, testable rules rather than a model, so the site can always say why it chose something: *"You can make tool calls, but need practice handling failed ones."*

## 6. What AI generates

| Fixed and reviewed | Personalised by AI |
|---|---|
| Skills, prerequisites, objectives | Alternative explanations |
| Core explanation and worked example | Hints and feedback |
| Rubrics and acceptance criteria | Review questions in new situations |
| Milestone projects | Project domains, data and bug variants |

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
| 1. Lesson 1 | Complete lesson with code editor, tests, debug task and project | A developer can finish it in the browser without assistance |
| 2. Memory | Accounts, saved attempts, skill status, reviews, Today screen | Simulated learners get the right review on the right day |
| 3. Adaptation | Diagnosis rules, help levels, equivalent projects | Each row of the "goes wrong" table has a passing test |
| 4. Stage 1 | Lessons 2–8, diagnostic, milestone project | A learner can start at the right place and complete the stage |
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
| Writing 48 lessons is the largest job | Prove Stage 1 first, then reuse its templates |

## 10. Decisions to confirm

1. **Audience:** you first and then a small pilot *(assumed)*, or public from day one? Public adds abuse protection, privacy work and higher model spend to step 2.
2. **Exercise language:** Python only *(assumed)*, or C# as well? C# roughly doubles exercise writing and needs a different way to run code.
3. **Scope:** the full agentic engineer path *(assumed)*, with your RAG syllabus as Stages 2, 3 and part of 5?
