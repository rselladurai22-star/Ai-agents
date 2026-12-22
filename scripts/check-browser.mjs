// Drives the built site in Chromium. Needs Playwright, and the site running:
//   npm run build && npm start      then      npm run check:browser
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const site = process.env.SITE ?? "http://localhost:3000";
const shots = process.env.SHOTS;
const dir = "content/lessons/01/exercises";
const file = (id, name) => readFileSync(`${dir}/${id}/${name}.py`, "utf8");
let failures = 0;
const check = (name, ok, extra = "") => { if (!ok) failures++; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${ok ? "" : extra}`); };

const browser = await chromium.launch();
const errors = [];

/** A separate learner with their own saved progress. */
async function learner() {
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("dialog", (d) => d.accept());
  const shot = async (name) => { if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); } };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("course-progress-v1")));
  const open = (part) => page.goto(`${site}/lessons/1${part ? `/${part}` : ""}`);
  const type = async (id, code) => {
    await page.locator(`#${id} .cm-content`).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.evaluate((text) => {
      const data = new DataTransfer();
      data.setData("text/plain", text);
      document.activeElement.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    }, code);
  };
  const press = async (id, name) => {
    await page.locator(`#${id} .actions`).getByRole("button", { name, exact: true }).click();
    await page.locator(`#${id} .output h4, #${id} .output .status`).first().waitFor({ timeout: 60000 });
  };
  return { page, shot, saved, open, type, press };
}

async function exercises({ page, shot, saved, open, type, press }) {
  // 1. Every exercise in the Python that learners use
  await page.goto(site);
  const ids = readdirSync(dir);
  const jobs = ids.flatMap((id) => ["solution", "starter"].map((n) => ({ id: `${id}/${n}`, code: file(id, n), tests: file(id, "tests") })));
  const outcome = await page.evaluate(async (jobs) => {
    const w = new Worker("/py-worker.mjs", { type: "module" });
    const out = {};
    for (const j of jobs) out[j.id] = await new Promise((r) => {
      const on = ({ data }) => { if (data.id === j.id) { w.removeEventListener("message", on); r(data.result.results.map((t) => t.ok)); } };
      w.addEventListener("message", on);
      w.postMessage(j);
    });
    w.terminate();
    return out;
  }, jobs);
  check(`${ids.length} solutions pass in the browser`, ids.every((id) => outcome[`${id}/solution`].every(Boolean)));
  check(`${ids.length} starters fail in the browser`, ids.every((id) => !outcome[`${id}/starter`].every(Boolean)));
}

async function sectionOne({ page, shot, saved, open, type, press }) {
  // 2. A learner works through Section 1
  await open();
  check("overview starts as not started", await page.getByText("Not started").isVisible());
  await open("1-cannot-know");
  await page.locator(".option").nth(0).click();
  await page.getByRole("button", { name: "Lock in my prediction" }).click();
  check("prediction shows the explanation", await page.getByText("Not quite.").isVisible());
  await press("s1-build", "Check");
  check("unfinished code fails", await page.locator("#s1-build .tests .bad").first().isVisible());
  await type("s1-build", file("s1-build", "solution"));
  await press("s1-build", "Run");
  check("run shows output", await page.locator("#s1-build .output").getByText("Good news!").first().isVisible());
  check("run shows the conversation", await page.locator("#s1-build .lanes .got").isVisible());
  await press("s1-build", "Check");
  check("solution passes without help", await page.locator("#s1-build").getByText("Passed without help").isVisible());
  await page.locator("#s1-break").getByRole("button", { name: /Show a hint/ }).click();
  await type("s1-break", file("s1-break", "solution"));
  await press("s1-break", "Check");
  check("a hint is recorded as help", await page.locator("#s1-break").getByText("Passed with help").isVisible());
  await type("s1-check", "while True:\n    pass\n");
  await press("s1-check", "Run");
  check("an endless loop is stopped", await page.locator("#s1-check").getByText("Stopped after 10 seconds").isVisible());
  await type("s1-check", "print(1/0)");
  await press("s1-check", "Run");
  check("Python restarts and shows the line of an error", await page.locator("#s1-check").getByText("Line 1: ZeroDivisionError").isVisible());
  await page.locator("textarea").fill("The instruction makes it less likely but the model still has no order data.");
  await page.getByRole("button", { name: "Compare with a strong answer" }).click();
  await page.locator(".why input[type=checkbox]").first().check();
  await page.getByRole("button", { name: "Save my marks" }).click();
  check("explanation is marked", await page.getByText("1 of 3 points, marked by you").isVisible());
  await shot("section-1");
  await page.reload();
  check("progress and code survive a reload", await page.locator("#s1-check .cm-content").getByText("1/0").isVisible());
}

async function projectsAndEvaluation({ page, shot, saved, open, type, press }) {
  // 3. The solution unlocks after three failed checks
  await open("4-bad-data");
  for (let i = 0; i < 3; i++) await press("s4-check", "Check");
  await page.locator("#s4-check").getByRole("button", { name: "Show the solution" }).click();
  await press("s4-check", "Check");
  check("using the solution counts as help", await page.locator("#s4-check").getByText("Passed with help").isVisible());

  // 4. Projects
  await open("projects");
  check("Project B offers a way out", await page.locator("#project-b").getByText("Not getting anywhere?").isVisible());
  await type("project-b", file("project-b", "solution"));
  await press("project-b", "Run");
  await shot("projects");
  await press("project-b", "Check");
  check("Project B passes", await page.locator("#project-b").getByText("Passed without help").isVisible());

  // 5. Evaluation: fail version A, then pass version B
  await open("evaluation");
  await page.getByRole("button", { name: "Start the evaluation" }).click();
  check("the clock runs", await page.getByText(/59:\d\d left|60:00 left/).isVisible());
  await page.waitForTimeout(500);
  await shot("evaluation");
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  await page.getByRole("button", { name: "See my result" }).click();
  check("an empty attempt does not pass", await page.getByText(/Not passed yet/).isVisible());
  await shot("result");
  await page.getByRole("button", { name: "Start the other version" }).click();
  await type("eval-b-build", file("eval-b-build", "solution"));
  await type("eval-b-debug", file("eval-b-debug", "solution"));
  const answers = [2, 1, 1, 0, 2, 1];
  const sets = page.locator("fieldset");
  for (let i = 0; i < answers.length; i++) await sets.nth(i).locator(".option").nth(answers[i]).click();
  for (const t of await page.locator("textarea").all()) await t.fill("My code sends the question; the model asks; my code runs it.");
  await page.reload();
  check("the evaluation survives a reload", (await page.locator("textarea").first().inputValue()).startsWith("My code"));
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  for (const b of await page.locator(".why input").all()) await b.check();
  await page.getByRole("button", { name: "See my result" }).click();
  check("a full attempt passes with 100%", await page.getByText("Passed: 100%").isVisible(), await page.locator(".panel").innerText().catch(() => ""));
  await open();
  check("the lesson is now demonstrated", await page.getByText("Demonstrated", { exact: true }).isVisible());
  await shot("overview");

  // 6. Time runs out while the page is closed
  await open("evaluation");
  await page.getByRole("button", { name: "Start the other version" }).click();
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("course-progress-v1"));
    s.exam.startedAt -= 61 * 60 * 1000;
    localStorage.setItem("course-progress-v1", JSON.stringify(s));
  });
  await page.reload();
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  check("an expired attempt is submitted", (await saved()).exam.submitted === true);
}

async function layout({ page, shot, saved, open, type, press }) {
  // 7. Phone width
  await page.setViewportSize({ width: 390, height: 844 });
  for (const part of ["", "2-describe", "3-round-trip", "practice", "projects", "evaluation"]) {
    await open(part);
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`no sideways scrolling on a phone: ${part || "overview"}`, wide <= 0, `${wide}px`);
    await shot(`phone-${part || "overview"}`);
  }
  await open("3-round-trip");
  await page.locator("#s3-build .cm-editor").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const drift = await page.evaluate(() => {
    const at = (sel) => [...document.querySelectorAll(`#s3-build ${sel}`)].filter((e) => e.offsetHeight).slice(-1)[0].getBoundingClientRect().bottom;
    return Math.abs(at(".cm-lineNumbers .cm-gutterElement") - at(".cm-line"));
  });
  check("line numbers line up with the code", drift < 4, `${drift}px`);
  await page.goto(site);
  await shot("phone-home");
  await page.setViewportSize({ width: 1360, height: 900 });
  await shot("home");
  await open("2-describe");
  await page.waitForTimeout(500);
  await shot("section-2");
}

// The four journeys do not depend on each other, so they run at the same time.
await Promise.all([exercises, sectionOne, projectsAndEvaluation, layout].map(async (journey) => {
  try { await journey(await learner()); } catch (e) { check(`${journey.name} finished`, false, String(e)); }
}));
check("no errors in the browser console", errors.length === 0, errors.join("\n"));
await browser.close();
console.log(failures ? `${failures} checks failed` : "All browser checks passed");
process.exit(failures ? 1 : 0);
