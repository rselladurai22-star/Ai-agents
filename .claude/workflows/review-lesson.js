export const meta = {
  name: 'review-lesson',
  description: 'Four independent reviewers and a QA lead check a lesson in four rounds',
  whenToUse: 'Before a lesson is called finished. Run the audit (rounds 1 to 3), fix what it confirms, then run the retest (round 4).',
  phases: [
    { title: 'Round 1: review alone', detail: 'Four reviewers work without seeing each other' },
    { title: 'Round 2: challenge', detail: 'Each tries to disprove the findings of the others' },
    { title: 'Round 3: settle and fill gaps', detail: 'Disputes are argued out and untested areas are covered' },
    { title: 'Verdict', detail: 'The QA lead reproduces the findings and writes the report' },
    { title: 'Round 4: retest', detail: 'All four check the fixes and look for new damage' },
  ],
}

// args: { mode: "audit" | "retest", lessons: [102, 103] or lesson: 1 (0 is the foundation lesson, and 101 onwards are F1 onwards of the foundation track), scratch: "/abs/dir", date: "2027-01-31", base?: "commit before the fixes", note?: "anything about this machine, such as where a browser driver is" }
const { mode, lesson, scratch, date, base, note } = args, lessons = args.lessons ?? [lesson]
if (!['audit', 'retest'].includes(mode) || !lessons.length || !lessons.every(Number.isInteger) || !scratch || !date) throw new Error('args needs mode (audit or retest), lesson, scratch and date')
const nn = (n) => String(n).padStart(2, '0'), report = lessons.map((n) => `docs/reviews/lesson-${nn(n)}.md`).join(', ')
const called = lessons.map((n) => (n > 100 ? `lesson F${n - 100} (number ${n} in the code)` : `Lesson ${n}`)).join(', ')
const several = lessons.length > 1 ? `Each lesson counts for itself: give every one of them the same full attention, name the lesson at the start of each finding's title and location, and let the evidence for an area say what you did in each. ` : ''

// Every area has one owner. Those that nobody tested are handed out again in round 3.
const TEAM = [
  { id: 'BA', role: 'business-analyst', port: 4101, areas: ['Facts and answer keys', 'Requirements traced to evidence', 'Business logic', 'End-to-end', 'Requirement drift', 'Mock data leakage', 'Data simulation is admitted', 'Incomplete implementation'] },
  { id: 'PO', role: 'product-owner', port: 4102, areas: ['Depth and practical value', 'Wording and clarity', 'UI', 'UX', 'Navigation', 'Responsive', 'Accessibility', 'Compatibility'] },
  { id: 'AR', role: 'architect', port: 4103, areas: ['API', 'Database', 'Integration', 'State management', 'Concurrency', 'Security', 'Performance', 'Load', 'Stress', 'Reliability', 'Recovery', 'Deployment', 'Data lifecycle', 'Silent failures', 'Duplicate implementation', 'Dead code', 'Hardcoded values', 'Architecture', 'Dependencies exist', 'Technical debt'] },
  { id: 'QA', role: 'qa', port: 4104, areas: ['Functional', 'Negative', 'Boundary', 'Exploratory', 'Regression', 'Exercise tests accept right answers', 'Exercise tests refuse wrong answers', 'Fake functionality', 'False success messages', 'Broken integrations', 'Test bias', 'False test coverage', 'Mutation testing'] },
]
const LEAD = { id: 'LEAD', role: 'qa-lead', port: 4105 }

const text = { type: 'string' }
const list = (items) => ({ type: 'array', items })
const object = (properties, optional = []) => ({ type: 'object', properties, required: Object.keys(properties).filter((k) => !optional.includes(k)) })
const STATUS = { type: 'string', enum: ['PASS', 'FAIL', 'BLOCKED', 'NOT TESTED'] }
const SEVERITY = { type: 'string', enum: ['critical', 'major', 'minor'] }
const FINDING = object({ title: text, severity: SEVERITY, area: text, location: text, steps: text, expected: text, actual: text, evidence: text, cause: text, fix: text })
const COVERAGE = object({ area: text, status: STATUS, evidence: text })
const REVIEW = object({ findings: list(FINDING), coverage: list(COVERAGE) })
const VOTE = object({ id: text, vote: { type: 'string', enum: ['confirm', 'reject', 'unsure'] }, reason: text })
const CHALLENGE = object({ votes: list(VOTE) })
const SETTLE = object({ votes: list(VOTE), findings: list(FINDING), coverage: list(COVERAGE) })
const VERDICT = object({
  verdict: { type: 'string', enum: ['PASS', 'FAIL', 'BLOCKED'] }, summary: text,
  lessons: list(object({ lesson: { type: 'integer' }, verdict: { type: 'string', enum: ['PASS', 'FAIL', 'BLOCKED'] } })),
  defects: list(object({ id: text, title: text, severity: SEVERITY, location: text, steps: text, expected: text, actual: text, fix: text, status: { type: 'string', enum: ['open', 'fixed'] } })),
  rejected: list(object({ id: text, reason: text })),
})
const RETEST = object({ checks: list(object({ id: text, status: STATUS, evidence: text })), findings: list(FINDING) })

const brief = (r) => `You are one of a team reviewing ${called} of the course website in this repository. First read .claude/agents/review-${r.role}.md and take that role.

Ground rules
- Change nothing in the repository, and run no git command that writes. ${r === LEAD ? `You write only the report of each lesson: ${report}. Each report stands alone, with its own verdict.` : ''} Keep scripts, copies and output in ${scratch}/${r.id} (create it). To break code on purpose, copy the needed files there first, without node_modules (link to it) or .data.
- The site is already built. Start your own copy with its own database: DATA_DIR=${scratch}/${r.id}/data npx next start -p ${r.port}. Stop it when you finish, by its process id. Never touch the other reviewers' servers or files, and never run "next build" or "next dev" in the repository.
- npm run check:engines runs the main path in Firefox or WebKit (see README). Set SITE to your own copy and DRIVER_PORT to ${r.port + 100}. ${note ?? ''}
- Playwright and Chromium are installed: require("playwright") works from any directory. Don't install another. Other tools may be installed in your own folder only. Test only localhost. Send nothing about the project to outside services.
- Lesson content is in ${lessons.map((n) => `content/lessons/${nn(n)}/`).join(', ')} and content/support/. Read all of it, whatever your role. ${several}README.md explains the rest, docs/AUTHORING.md how a lesson has to be, and docs/BRIEFS.md what each one covers.
- Keep any single command under two minutes, and scripts to about one.
- Report only what you ran or read yourself, with evidence: the exact text, a command's output, a stored row or a screenshot path. Never guess. Report defects, not matters of taste. An empty list is a fine answer.
- Known limits listed in README.md are accepted decisions, not defects.

`
const team = (title, prompt, schema) => {
  phase(title)
  return parallel(TEAM.map((r) => () => agent(brief(r) + prompt(r), { label: r.role, phase: title, schema })))
}
const need = (results, title) => {
  const missing = TEAM.filter((_, i) => !results[i]).map((r) => r.role)
  if (missing.length) log(`${title}: no result from ${missing.join(', ')}. The verdict can't be PASS.`)
  return missing
}
const json = (x) => JSON.stringify(x, null, 1)

if (mode === 'retest') {
  const title = 'Round 4: retest'
  const results = await team(title, (r) => `This is round 4 of 4. The confirmed defects are in ${report}, and the fixes are in "git diff ${base ?? 'HEAD~1'}".
1. Retest every open or fixed defect in the report, by its id, with its own reproduction steps. Don't accept a fix from reading the code if you can run it.
2. Look for damage caused by the fixes, in your own areas: ${r.areas.join(', ')}. Read the whole diff.
Report new defects as findings.`, RETEST)
  const missing = need(results, title)
  phase('Verdict')
  const verdict = await agent(brief(LEAD) + `This is the final decision, after round 4. Results by reviewer:
${json(TEAM.map((r, i) => ({ reviewer: r.role, result: results[i] ?? 'NO RESULT' })))}
Reviewers without a result: ${missing.join(', ') || 'none'}. If there are any, the verdict is BLOCKED at best.
Reproduce each new finding and each defect that any reviewer still sees. Then update ${report}: set each defect to fixed or open, add confirmed new ones, and add a "Round 4" section, dated ${date}, with the verdict at the top of the file changed to match. Return every defect, old and new.`, { label: 'qa-lead', phase: 'Verdict', schema: VERDICT })
  return { verdict, missing }
}

// Round 1. Nobody sees anybody else's work.
const first = await team('Round 1: review alone', (r) => `This is round 1 of 4: your independent review.
Test each of your areas and report its status with evidence, using these exact names: ${r.areas.join('; ')}.
Also read the whole lesson from your role's point of view and report every mistake you can prove, in any area.
Derive the expected result from docs/PLAN.md and the lesson's text, never from the code. NOT TESTED is an honest status. PASS without evidence isn't.`, REVIEW)
const missing = need(first, 'Round 1')
const findings = first.flatMap((r, i) => (r?.findings ?? []).map((f, n) => ({ id: `${TEAM[i].id}-${n + 1}`, by: TEAM[i].role, ...f })))
const coverage = first.flatMap((r, i) => TEAM[i].areas.map((area) => ({ owner: TEAM[i].role, ...(r?.coverage.find((c) => c.area === area) ?? { area, status: 'NOT TESTED', evidence: '' }) })))
log(`Round 1: ${findings.length} findings; ${coverage.filter((c) => c.status === 'NOT TESTED' || c.status === 'BLOCKED').length} of ${coverage.length} areas still untested`)

// Round 2. Everyone tries to disprove what the others found.
const votes = {}
const addVotes = (results, round) => results.forEach((r, i) => r?.votes.forEach((v) => { (votes[v.id] ??= []).push({ round, by: TEAM[i].role, vote: v.vote, reason: v.reason }) }))
const second = await team('Round 2: challenge', (r) => `This is round 2 of 4: challenge. Below are the other reviewers' findings. Try to disprove each one: reproduce it, look for the reason it might be intended, and check the claimed severity. Vote on every id. Confirm only what you saw for yourself or can prove from the text. Say in the reason what you did.
${json(findings.filter((f) => f.by !== r.role))}`, CHALLENGE)
need(second, 'Round 2')
addVotes(second, 2)
const disputed = findings.filter((f) => { const v = votes[f.id] ?? []; return v.length < TEAM.length - 1 || v.some((x) => x.vote !== 'confirm') })
const gaps = coverage.filter((c) => c.status === 'NOT TESTED' || c.status === 'BLOCKED')
log(`Round 2: ${findings.length - disputed.length} agreed by all, ${disputed.length} disputed`)

// Round 3. Disputes are argued with everyone's reasons on the table, and gaps go to a different reviewer.
const third = await team('Round 3: settle and fill gaps', (r) => {
  const mine = gaps.filter((g, i) => TEAM.filter((t) => t.role !== g.owner)[i % (TEAM.length - 1)] === r)
  return `This is round 3 of 4: discussion.
1. These findings are disputed. Read every argument, including those against your own findings, test again where it would settle the matter, and cast a final vote on each id. Change your mind if the evidence is better than yours, and answer the strongest argument on the other side.
${json(disputed.map((f) => ({ ...f, discussion: votes[f.id] ?? [] })))}
2. These areas are still untested. Test them now, and report their status under the same names: ${json(mine.map((g) => ({ area: g.area, sofar: g.evidence })))}
3. All findings so far: ${json(findings.map((f) => `${f.id} ${f.title}`))}. What has the whole team overlooked? Spend real effort on the parts of the lesson and the site that no finding mentions. Report anything new, with evidence.`
}, SETTLE)
need(third, 'Round 3')
addVotes(third, 3)
const late = third.flatMap((r, i) => (r?.findings ?? []).map((f, n) => ({ id: `${TEAM[i].id}-R3-${n + 1}`, by: TEAM[i].role, ...f })))
for (const r of third) for (const c of r?.coverage ?? []) { const old = coverage.find((x) => x.area === c.area); if (old && old.status !== 'PASS' && old.status !== 'FAIL') Object.assign(old, c) }
log(`Round 3: ${late.length} new findings`)

phase('Verdict')
const verdict = await agent(brief(LEAD) + `This is your decision after round 3. Fixing and a retest (round 4) follow.
Findings with everyone's votes and reasons: ${json(findings.map((f) => ({ ...f, discussion: votes[f.id] ?? [] })))}
New in round 3, not yet checked by anybody else, so check them with extra care: ${json(late)}
Coverage: ${json(coverage)}
Reviewers without a result in round 1: ${missing.join(', ') || 'none'}.

Reproduce every critical and major finding and every new or disputed one. Merge duplicates (keep one id and name the others in its title line). Then write ${report}: the verdict and a short summary, dated ${date}; the defect register (id, severity, status open, where, steps, expected, actual, cause, proposed fix), most serious first; the findings you rejected and why; the coverage table with PASS, FAIL, BLOCKED or NOT TESTED and the evidence; and the requirement traceability from the business analyst's evidence. Plain English, no filler. Return every accepted defect, with status open.`, { label: 'qa-lead', phase: 'Verdict', schema: VERDICT })
return { verdict, missing, untested: coverage.filter((c) => c.status === 'NOT TESTED' || c.status === 'BLOCKED') }
