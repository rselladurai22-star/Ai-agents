# Briefs for the lessons of two modules

The Foundation track (F2 to F18) and AI application foundations (Lessons 2 to 8). [AUTHORING.md](AUTHORING.md) says how a lesson is written. The brief fixes the scope, so that lessons don't repeat each other. Inside it, the author decides.

- Foundation track: 4 sections of 45 to 60 minutes and the full finish (practice, debug lab, three projects, evaluation, reviews, extra practice), 7 to 8 hours in all. F1 has six sections because it opens the track.
- Lessons 2 to 8: 5 sections and the full finish, about 10 hours, like Lesson 1.
- "World" is where the examples of a lesson come from. Each lesson has its own, so nobody sees the same shop twice. Sections may share one world, so that a program grows through the lesson. Debug lab, projects, evaluation and reviews use others.
- The short tour (`content/lessons/00`) has small versions of some of these topics. Go clearly further, with other examples. Never copy a task.
- "Leads to" names the later lesson that builds on it. Leave its topic to it, and say in one sentence where it comes.

## Foundation track

### F2 (102) How machines learn
Topics: features, labels, training, prediction; rules-based programming compared with learning from examples. World: how long a repair workshop for bicycles needs for a job.
1. The same task twice: written rules and learned from examples, compared on the same new jobs.
2. Features and labels: turning a messy job card into a row of numbers. What a model can't know because nobody measured it. A category becomes numbers (one-hot).
3. Training: guess, measure the miss, adjust, repeat. By hand for one weight, then code with two weights and a bias. What a learning rate does. Features on very different scales.
4. Prediction in use: the saved model, the same preparation in training and use, inputs outside of what it has seen, when to train again.
Leads to: F3 (other kinds), F5 (gradients), F6 (judging it).

### F3 (103) Types of machine learning
Topics: supervised, unsupervised, self-supervised, reinforcement learning, with practical examples. World: a music streaming service, and a warehouse robot for the last section.
1. Supervised: a number or a category. Nearest neighbours by hand.
2. Unsupervised: groups without labels. k-means by hand. How many groups, and who gives them a meaning.
3. Self-supervised: the data makes its own questions. Hide a word and learn from it. Why language models can learn from raw text.
4. Reinforcement: trying, reward, exploring or using what works. A bandit, then a small grid with Q-values. A reward that teaches the wrong thing.
Leads to: F11 (how self-supervised, supervised and reinforcement learning make an assistant).

### F4 (104) Data fundamentals
Topics: data quality, labelling, bias, training/validation/test splits, leakage. World: a city's reports about potholes and street lights.
1. Dirty data: missing, double, wrong units, impossible values. A report on quality before any model.
2. Labels come from people: guidelines, two labellers, agreement beyond chance (Cohen's kappa by hand), unclear cases.
3. Who is missing: bias from how data was collected, results for each group, what can be done and what can't.
4. Honest splits: training, validation, test. Split by time or by group. Three real leaks and how to find them.
Leads to: F6, and Lesson 8.

### F5 (105) Essential maths intuition
Topics: vectors, matrices, dot products, probability, distributions, gradients; small coding examples. World: recipes and tastes (sweet, salty, sour) for the vectors, a bus stop for the chances. No formula without a picture and a number.
1. Vectors and dot products: a list of numbers as an arrow, length, how far two point the same way (cosine).
2. Matrices: many dot products at once. A table that turns one list into another. Shapes that don't fit, and how to read the error.
3. Probability and distributions: shares, conditional chances, expected value, softmax, why multiplying many small chances needs logarithms.
4. Gradients: which way is down. Slopes by a tiny step, two knobs at once, a check of a gradient by numbers.
Leads to: F6, F7, F9, F10.

### F6 (106) Training and evaluating models
Topics: loss functions, optimisation, overfitting, generalisation, precision and recall. World: a clinic that wants to know who will miss an appointment.
1. Loss: squared error and log loss, why the loss isn't the goal, what one very wrong and very sure answer costs.
2. Optimisation: logistic regression with gradient descent by hand and in code, batches, learning rate, reading a loss curve.
3. Overfitting and generalisation: training and validation curves, early stopping, more data, a simpler model.
4. Judge it: confusion matrix, precision, recall, F1, the threshold as a business decision, rare events and a silly baseline.
Leads to: F7, F17.

### F7 (107) Neural networks explained
Topics: neurons, layers, weights, activations, the intuition of backpropagation. World: a greenhouse that decides when to open its windows.
1. One neuron and its activation (step, sigmoid, ReLU). What it can separate, and what it can't (XOR).
2. Layers: a forward pass by hand and in code. Counting weights. Why it needs an activation between layers.
3. Backpropagation: who is to blame. The chain rule with numbers in a small network, checked against tiny steps.
4. Train it: a small network from zero that learns XOR and the windows. What goes wrong: equal starting weights, dead neurons, exploding steps.
F1 Section 3 has a network whose weights are given. Here learners train one.
Leads to: F10, F11.

### F8 (108) Tokens and tokenisation
Topics: how text becomes tokens; effects on input length, output length, cost, languages. World: a translation office.
1. Why not letters or words: vocabulary, unknown words, a first tokenizer and back again without loss.
2. Byte-pair encoding: learn the merges by hand and in code, apply them in the right order. Bytes and UTF-8.
3. What it costs: input and output tokens, languages and scripts, code, tables and JSON, numbers. Estimate, then measure.
4. What follows from it: counting letters, spaces at the end, cutting text in the middle of a character, output limits, special tokens that come from a user.
The tour's Section 2 has a small tokenizer. Lesson 2 has budgets and bills in an application: leave them to it.

### F9 (109) Representing meaning with embeddings
Topics: turning text into vectors, similarity, semantic relationships, limitations. World: a museum's collection.
1. From words to vectors: one-hot says nothing about meaning. Count neighbours, and similar words get similar lists.
2. Learned embeddings: a tiny skip-gram or factorisation that learns from sentences. Relationships as directions, and how far that really holds.
3. Search by meaning: sentence vectors, cosine, ranking, a threshold for "nothing fits", compared with keyword search.
4. Limits: opposites that are close, numbers and names, negation, bias, two models whose vectors can't be mixed, languages.
No real embedding model runs in the browser: say so, and say what a real one gives (hundreds or thousands of numbers).
Leads to: Lessons 13 to 15 (search in depth).

### F10 (110) Attention and transformers
Topics: why context matters, attention mechanisms, positional information, transformer architecture. World: sentences with words that have two meanings (bank, bat, spring, light).
1. Why context matters: a fixed vector can't do it. Averaging neighbours, and why that isn't enough.
2. Attention: query, key, value, by hand with three words and in code. Scaling, softmax, the mask that hides the future.
3. Position: without it, "dog bites man" equals "man bites dog". Added positions, and the idea of relative ones.
4. The whole block: several heads, residual connections, normalisation, the feed-forward part, stacked. A tiny transformer's forward pass, shapes at every step, and why cost grows with the square of the length.
Leads to: F11, F12.

### F11 (111) How large language models work
Topics: next-token prediction, pretraining, instruction tuning, preference training. World: a cook's notebook and recipe texts for training. 
1. Next-token prediction: n-grams in code, what a longer context needs, perplexity as a measure.
2. Pretraining: a loop over text, a loss that falls, what a base model does with a question (it continues it), data and cut-off date.
3. Instruction tuning: examples of conversations, chat templates, which tokens count for the loss, what changes and what doesn't.
4. Preference training: pairs of answers, a reward model by hand, what goes wrong (flattery, length). An idea of direct methods (DPO).
Leads to: F12, F15.

### F12 (112) Training vs inference
Topics: what happens when you send a request; model weights compared with information supplied in the conversation. World: the help desk of a railway company.
1. One request from start to end: tokens, forward pass, one token, again. Prefill and decode, time to first token, tokens per second. Measured on a simulated server.
2. Weights or context: what the model knows from training, what you send. Which one wins, and how to test which one an answer came from.
3. Nothing is learned in use: two requests don't know each other. "It learned from my correction" and what really happened. Fine-tuning, prompt or retrieval: a first decision.
4. Serving: the key-value cache by hand, batches, why long inputs cost memory, prompt caching, what fits on which machine (size = parameters × bytes).
Leads to: F14, F16, Lesson 2, Lesson 9.

### F13 (113) Controlling model responses
Topics: temperature, sampling, output limits, stop conditions, why responses vary. World: a newsletter office that writes subject lines and weather texts.
1. From scores to a choice: softmax, greedy, temperature. What it does to the ranking (nothing) and to the odds.
2. Cutting off the tail: top-k, top-p, min-p, their order, repetition penalties and their damage.
3. Stopping: end token, stop sequences, maximum length. Telling "finished" from "cut off", and what the application does then.
4. Why responses vary, even at temperature 0. Seeds, batches, model versions. How to test something that varies: repeat, check properties, count.
Note in the lesson that some current reasoning models don't accept every sampling setting. Check the current documentation.
The tour's Section 4 has softmax and sampling: refresh it quickly and go further.

### F14 (114) Context and conversational memory
Topics: context windows, message roles, conversation history, truncation, application-managed memory. World: an assistant for a moving company, with talks over several days.
1. The model starts from nothing each time: roles, and the history that your code sends.
2. The window: count, keep the instructions and the newest turns, never split a tool call from its result, room for the answer.
3. Shorten or summarise: what gets lost. Compare three ways on the same talk by the facts that survive, and by cost.
4. Memory that the application keeps: save facts outside of the talk, choose what goes back in, correct and delete, one person's memory never reaches another.
Leads to: Lesson 2 (budgets), Lessons 36 and 37 (long-term memory).

### F15 (115) Capabilities and limitations
Topics: hallucinations, outdated knowledge, inconsistent reasoning, bias, unreliable confidence. World: a library's information desk and a legal office's drafts.
1. Hallucination: why a fluent model invents, which questions invite it, checking claims against a source.
2. Outdated knowledge: cut-off date, the present date, facts that change. Give it the source, or don't answer.
3. Reasoning that isn't stable: the same question in other words, an irrelevant detail, long chains. Ask several times and compare; let code do the sums.
4. Bias and confidence: swap a name and compare; "I'm 95% sure" against how often it is right (calibration by hand). When to ask a person.
Leads to: F17, F18, Lesson 7.

### F16 (116) Using a model from an application
Topics: API requests, streaming, structured responses, errors, latency, token usage. World: a hotel chain's back office that sorts guest reviews.
1. The request and the response, as raw HTTP and JSON: headers, key, body, stop reason, usage. A small client by hand. Where the key belongs, and where never.
2. Streaming: server-sent events by hand, pieces of text, the end, a connection that breaks. What users feel (time to first token).
3. Structured responses: ask for JSON, read it, check it, what to do when it's wrong. Only the idea: Lesson 4 goes into depth.
4. Errors, latency and usage: which status means what (400, 401, 429, 500, 529), retry or not, a time limit, a log line for each request with tokens, time and cost.
All against a simulated server. The formats must match the official documentation. Include, as optional text, how to run the same client with a real key on one's own computer.
Leads to: Lessons 1, 4 and 7.

### F17 (117) Evaluating an AI feature
Topics: expected behaviour, test datasets, correctness, repeatability, comparison with a simple baseline. World: an app that writes short answers from a museum shop's product data.
1. Say what good means: from "it should be helpful" to checks that a program can do, and those that need a person.
2. A test set: usual, rare, difficult and forbidden cases, where they come from, how many.
3. Correct and repeatable: exact, contains, rubric. Several runs for each case, the share that passes, the spread, small numbers and chance.
4. Compare: with a simple baseline, with the last version, case by case. When a better average hides a new failure.
Leads to: Lesson 8 builds it to production standard, with logs and a baseline on file.

### F18 (118) Privacy and responsible use
Topics: sensitive data, untrusted input, human review, appropriate automation boundaries. World: a job centre and a small clinic's inbox.
1. Sensitive data: what must not leave. Find and mask it before the request, put it back after. Its limits, logs, how long data is kept, consent.
2. Untrusted input: text that gives orders (prompt injection), from users and from documents. Why a rule in the prompt isn't a wall. Limits in code.
3. Human review: which cases, what the person sees, why people wave things through, measuring whether review works.
4. Where automation stops: reversible or not, who is harmed, a table of what the system may do alone. The right to an explanation, a record of decisions, and a way to stop it.
General ideas of laws such as the GDPR and the EU AI Act only as far as official sources state them, with "not legal advice".
Leads to: Lessons 20, 32 and 44.

## AI application foundations

Lesson 1 has built a tool-using assistant for a shop. These lessons use the same message format (`content/support/sim_model.py`) and Python. The examples of requests and responses must match the official documentation of the Messages API, with one sentence on how other providers differ. Real models vary, and simulated ones don't: each lesson has an optional step "With a real model", with code to run on one's own computer.

### Lesson 2 (02) Tokens, context windows and cost
World: a chat application of a garden centre. Projects: cost meter for a chat application (A), long-report summariser within a fixed budget (B), conversation trimmer that keeps key facts (C).
1. Where the money goes: usage of a real response, input and output prices, why the tenth turn costs more than the first.
2. Fit in the window: count before sending, room for the answer, what happens when it's too long.
3. Trim without breaking: pairs of tool call and result, pinned facts, summaries, and what each costs.
4. Pay less: prompt caching (order of the parts, what breaks it), shorter tool results, a smaller model for easy work, batches. Measure before and after.
5. Budgets and alarms: a limit for each user, conversation and day. What the application does at the limit. A report a manager can read.

### Lesson 3 (03) Instructions, messages and why wording changes results
World: customer replies of an energy supplier. Projects: support reply writer with tone and policy rules (A), bug report triage assistant (B), release note writer (C).
1. The parts of a good instruction: role, task, data, rules, format, examples. Turn a vague one into a testable one.
2. System, user and assistant: where each thing belongs. Separate data from orders, with tags.
3. Examples: few-shot, how they are chosen, what they teach by accident.
4. Rules that fight each other: order, exceptions, "never", and what to do with a case that no rule covers.
5. Prompts are code: versions, variables, a test for each change, compare two on the same cases. Stop guessing.
A simulated model can't read meaning. Design the exercises so that learners build prompt templates, checkers and comparisons with exact rules, and say honestly what the simulation can't show.

### Lesson 4 (04) Structured output and validation
World: delivery notes of a building supplier. Projects: invoice extractor (A), CV-to-profile parser (B), incident email to ticket converter (C).
1. From text to data: why "answer in JSON" isn't enough. Find and read it, the ways it fails.
2. A schema by hand: types, required, enum, nested, unknown fields. Write a small validator. "Not stated" isn't zero.
3. Three ways to get it: prompt, tool, the provider's structured output. What each guarantees, and what none does (that it's true).
4. Repair: send the exact error back, at most n times, then a person. Rules between fields (the sum of the lines equals the total). Quote the source for each value.
5. In production: versions of a schema, old data, measuring each field, cut-off answers.

### Lesson 5 (05) Designing tools: schemas, names, descriptions, errors
World: a car rental's booking desk. Projects: redesign a confusing set of calendar tools (A), inventory tools with useful errors (B), library booking tools (C).
1. How a model chooses: names and descriptions as the only thing it sees. Overlapping tools.
2. Inputs that can't be wrong: enum, dates with zones, ids from an earlier result, fewer parameters. The user's identity comes from the session, never from the model.
3. Results that help: short, with names and ids, pages, what was left out.
4. Errors as instructions: what went wrong, whether trying again helps, what to do instead.
5. The whole set: how many tools, one large or several small, read and write apart, confirmation for what can't be undone. Test a set with cases, and measure which tool is chosen.

### Lesson 6 (06) The agent loop: several tool calls, limits and stopping
World: a travel desk that plans a trip. Projects: travel planner with a step limit (A), log investigator using three tools (B), purchase comparison agent (C).
1. From one round trip to a loop: the smallest agent, message by message.
2. Several calls in one answer: in parallel, order of the results, one that fails.
3. When to stop: finished, step limit, time, cost, no progress. What the user gets at the limit.
4. Going in circles: the same call again, two tools that undo each other. Find it in the trace and stop it.
5. The loop as a component: events, a trace for each step, cancel, state that can be saved, tests with a scripted model.
Write a simulated model that plans several steps and reacts to results. F1 Section 5 has a very small loop: go clearly further.

### Lesson 7 (07) Failures: timeouts, retries, refusals, wrong but fluent answers
World: a weather and travel information service. Projects: make a fragile weather assistant reliable (A), payment status assistant with slow, failing services (B), currency converter with stale data (C).
1. What can fail, and where: network, model, tool, data, answer. A map of failures and who notices each.
2. Time limits and retries: which errors, backoff with jitter, `retry-after`, a budget for the whole request. Time is simulated.
3. Doing it twice: retries of something that writes. Idempotency keys. Circuit breaker and fallback.
4. Refusals and cut-offs: `stop_reason`, telling a refusal from an answer, what the user sees.
5. Wrong but fluent: check the answer against the tool results, stale data with its age, "I don't know" as a good answer. Injecting faults as a test.

### Lesson 8 (08) First evaluation set and a logged baseline
World: the shop assistant of Lesson 1, and a phone company. Projects: 20-case test set for the Lesson 1 assistant (A), regression suite for an extractor as in Lesson 4 (B), compare two prompts fairly (C).
1. From complaints to cases: input, expected behaviour, tags, source. A good case and a bad one.
2. Graders: exact, by field, tool and arguments, rubric. When a grader is wrong, and testing the grader.
3. The baseline: run, log everything that could change the result (model, prompt version, tools, data, date), save it, read it later.
4. Change one thing: compare case by case, fixed and broken, repeated runs, chance.
5. A gate: which cases must always pass, the total, what happens on red. Keep the set alive with new failures.
It ends the module: practice goes back to all of Lessons 1 to 7.
