# Lesson reviews

Each lesson is reviewed by the same team in four rounds before it is called finished. In Claude Code, run `/review-lesson 1`.

| Reviewer | Asks |
|---|---|
| Business analyst | Is it true, and does it do what was promised? |
| Product owner | Would the learner succeed, and come back? |
| Architect | Is it sound, safe and maintainable? |
| QA engineer | How do I break it, and would the tests notice? |
| QA lead | Is each finding real, and can we release? Decides PASS, FAIL or BLOCKED |

1. **Review alone.** The four work without seeing each other. Together they own 49 test areas.
2. **Challenge.** Each tries to disprove the others' findings.
3. **Discuss.** Disputes are settled with evidence, and untested areas are handed out again. The QA lead then reproduces the findings and writes the report. Defects are fixed.
4. **Retest.** All four check the fixes and look for new damage. The QA lead decides.

The roles are in `.claude/agents/`, and the rounds in `.claude/workflows/review-lesson.js`. One report for each lesson is kept in this folder.
