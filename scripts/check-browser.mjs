// Drives the built site in Chromium. Needs Playwright, and the site running:
//   npm run build && npm start      then      npm run check:browser
// JOURNEYS=reviews,design does only these, and LESSONS=102,103 works only through these lessons.
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
const YAML = createRequire(import.meta.url)("yaml");
const { chromium } = createRequire(import.meta.url)("playwright");

const site = process.env.SITE ?? "http://localhost:3000";
const shots = process.env.SHOTS;
const folder = (lesson) => `content/lessons/${String(lesson).padStart(2, "0")}`;
/** Options are shown in a mixed order, and keep their number from the file. */
const option = (i) => `.option:has(input[value="${i}"])`;
const file = (id, name, lesson = 1) => readFileSync(`${folder(lesson)}/exercises/${id}/${name}.py`, "utf8");
/** The lessons that are ready, in the order of the course: the foundation track, the tour, then Lesson 1 onwards. */
const place = (n) => (n > 100 ? n - 1000 : n);
const lessons = readdirSync("content/lessons").filter((f) => existsSync(`content/lessons/${f}/lesson.yaml`)).map(Number).sort((a, b) => place(a) - place(b));
const lessonName = (n) => (n > 100 ? `F${n - 100}` : n ? `Lesson ${n}` : "Short tour");
const toWork = lessons.filter((n) => !process.env.LESSONS || process.env.LESSONS.split(",").map(Number).includes(n));
/** The steps that a learner has to finish. */
const work = (steps) => steps.filter((s) => !["read", "try"].includes(s.kind) && !s.optional);
let failures = 0;
const check = (name, ok, extra = "") => { if (!ok) failures++; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${ok ? "" : extra}`); };

/** Waits for something to appear, because pages draw a moment after they open. */
const seen = (locator) => locator.waitFor({ timeout: 8000 }).then(() => true, () => false);
const browser = await chromium.launch();
const errors = [];
// The browser logs every refused request. These are refused on purpose.
const expected = ["status of 401", "status of 409", "ERR_INTERNET_DISCONNECTED", "ERR_FAILED"];

/** A separate learner with their own saved progress. */
async function learner(alsoExpected = []) {
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && ![...expected, ...alsoExpected].some((e) => m.text().includes(e)) && errors.push(m.text()));
  page.on("dialog", (d) => d.accept());
  const shot = async (name, p = page) => { if (shots) { mkdirSync(shots, { recursive: true }); await p.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); } };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("course-progress-v2")));
  const open = (part, lesson = 1) => page.goto(`${site}/lessons/${lesson}${part ? `/${part}` : ""}`);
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
  const jobs = toWork.flatMap((lesson) => readdirSync(`${folder(lesson)}/exercises`).flatMap((id) =>
    ["solution", "starter"].map((n) => ({ id: `${lesson}/${id}/${n}`, code: file(id, n, lesson), tests: file(id, "tests", lesson) }))));
  const ids = jobs.filter((j) => j.id.endsWith("/starter")).map((j) => j.id.slice(0, -"/starter".length));
  const outcome = await page.evaluate(async (jobs) => {
    const out = {};
    await Promise.all([0, 1, 2].map(async (n) => {
      const w = new Worker("/py-worker.mjs", { type: "module" });
      for (const j of jobs.filter((_, i) => i % 3 === n)) out[j.id] = await new Promise((r) => {
        const on = ({ data }) => { if (data.id === j.id) { w.removeEventListener("message", on); r(data.result?.results.map((t) => t.ok) ?? [data.problem]); } };
        w.addEventListener("message", on);
        w.postMessage(j);
      });
      w.terminate();
    }));
    return out;
  }, jobs);
  check(`${ids.length} solutions pass in the browser`, ids.every((id) => outcome[`${id}/solution`].every((ok) => ok === true)), ids.filter((id) => !outcome[`${id}/solution`].every((ok) => ok === true)).join(" "));
  check(`${ids.length} starters fail in the browser`, ids.every((id) => !outcome[`${id}/starter`].every(Boolean)), ids.filter((id) => outcome[`${id}/starter`].every(Boolean)).join(" "));
}

async function sectionOne({ page, shot, saved, open, type, press }) {
  // 2. A learner works through Section 1
  await open();
  check("overview starts as not started", await seen(page.getByText("Not started")));
  await open("1-cannot-know");
  await page.locator(option(0)).first().click();
  await page.getByRole("button", { name: "Lock in my prediction" }).click();
  check("prediction shows the explanation", await seen(page.getByText("Not quite.")));
  check("the solution is hidden at first", await page.getByText(/Show the solution|Compare with our solution/).count() === 0 && await seen(page.locator("#s1-build").getByText("becomes available after 3 checks")));
  await press("s1-build", "Check");
  check("unfinished code fails", await seen(page.locator("#s1-build .tests .bad").first()));
  await page.locator("#s1-build .cm-content").click();
  for (const typed of ['"""Say."""', "'''Say.''' + ''", 'f("a", "")', '""" """', '"""Say "no" or \'yes\'."""', "x = 'it' + \"s\"", 'print("a (b".split("(")[0])', 'x = "("', 'd = {"a": [1, (2)]}']) {
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    await page.keyboard.type(typed);
    const got = await page.locator("#s1-build .cm-content").innerText();
    check(`the editor adds nothing of its own: ${typed}`, got === typed, got);
  }
  await type("s1-build", file("s1-build", "solution"));
  await press("s1-build", "Run");
  check("run shows output", await seen(page.locator("#s1-build .output").getByText("Good news!").first()));
  check("run shows the conversation", await seen(page.locator("#s1-build .lanes .got")));
  await press("s1-build", "Check");
  check("solution passes without help", await seen(page.locator("#s1-build").getByText("Passed without help")));
  await page.locator("#s1-break").getByRole("button", { name: /Show a hint/ }).click();
  await type("s1-break", file("s1-break", "solution"));
  await press("s1-break", "Check");
  check("a hint is recorded as help", await seen(page.locator("#s1-break").getByText("Passed with help")));
  await type("s1-check", "while True:\n    pass\n");
  await press("s1-check", "Run");
  check("an endless loop is stopped", await seen(page.locator("#s1-check").getByText("Stopped after 10 seconds")));
  await press("s1-check", "Check");
  check("a check that never ends counts as a failed check", (await saved()).events.some((e) => e.key === "1:s1-check" && e.type === "check" && e.ok === false));
  await type("s1-check", "print(1/0)");
  await press("s1-check", "Run");
  check("Python restarts and shows the line of an error", await seen(page.locator("#s1-check").getByText("Line 1: ZeroDivisionError")));
  await page.locator("textarea").fill("The instruction makes it less likely but the model still has no order data.");
  await page.getByRole("button", { name: "Compare with a strong answer" }).click();
  await page.locator(".why input[type=checkbox]").first().check();
  await page.getByRole("button", { name: "Save my marks" }).click();
  check("explanation is marked", await seen(page.getByText("1 of 3 points, marked by you")));
  await shot("section-1");
  await page.reload();
  check("progress and code survive a reload", await seen(page.locator("#s1-check .cm-content").getByText("1/0")));
}

async function projectsAndEvaluation({ page, shot, saved, open, type, press }) {
  // 3. The solution unlocks after three failed checks
  await open("4-bad-data");
  for (let i = 0; i < 3; i++) await press("s4-check", "Check");
  await page.locator("#s4-check").getByRole("button", { name: "Show the solution" }).click();
  await press("s4-check", "Check");
  check("using the solution counts as help", await seen(page.locator("#s4-check").getByText("Passed with help")));

  // 4. Projects
  await open("projects");
  check("Project B offers a way out", await seen(page.locator("#project-b").getByText("Not getting anywhere?")));
  await type("project-b", file("project-b", "solution"));
  await press("project-b", "Run");
  await shot("projects");
  await press("project-b", "Check");
  check("Project B passes", await seen(page.locator("#project-b").getByText("Passed without help")));

  // 5. Evaluation: fail version A, then pass version B
  await open("evaluation");
  await page.getByRole("button", { name: "Start the evaluation" }).click();
  check("the clock runs", await seen(page.getByText(/59:\d\d left|60:00 left/)));
  await page.waitForTimeout(500);
  await shot("evaluation");
  check("no help is shown during the evaluation", await page.getByText(/Show a hint|Show the solution|Compare with our solution/).count() === 0 && await page.getByText("Results are stored under a key").count() === 0);
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  await page.getByRole("button", { name: "See my result" }).click();
  check("an empty attempt does not pass", await seen(page.getByText(/Not passed yet/)));
  check("the result says what was missed", await seen(page.getByText("You didn’t name the right cause")) && await seen(page.getByText("Where a person's identity comes from")));
  await shot("result");
  await page.getByRole("button", { name: "Start the other version" }).click();
  await type("eval-b-build", file("eval-b-build", "solution"));
  await type("eval-b-debug", file("eval-b-debug", "solution"));
  const answers = [2, 1, 1, 0, 2, 1];
  await page.getByRole("button", { name: "Show the possible causes" }).click();
  const sets = page.locator("fieldset");
  for (let i = 0; i < answers.length; i++) await sets.nth(i).locator(option(answers[i])).click();
  for (const t of await page.locator("textarea").all()) await t.fill("My code sends the question; the model asks; my code runs it.");
  await page.reload();
  check("the evaluation survives a reload", (await page.locator("textarea").first().inputValue()).startsWith("My code"));
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  for (const b of await page.locator(".why input").all()) await b.check();
  await page.reload();
  check("marks survive a reload", await seen(page.locator(".why input").first()) && await page.locator(".why input:not(:checked)").count() === 0);
  await page.getByRole("button", { name: "See my result" }).click();
  check("a full attempt passes with 100%", await seen(page.getByText("Passed: 100%")), await page.locator(".panel").innerText().catch(() => ""));
  await open();
  check("the lesson is now demonstrated", await seen(page.getByText("Demonstrated", { exact: true })));
  await shot("overview");

  // 6. Time runs out while the page is closed
  await open("evaluation");
  await page.getByRole("button", { name: "Start the other version" }).click();
  await page.locator("textarea").first().waitFor();
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("course-progress-v2"));
    const key = Object.keys(s.drafts).find((k) => k.startsWith("$exam") && s.drafts[k].text), exam = JSON.parse(s.drafts[key].text);
    s.drafts[key] = { text: JSON.stringify({ ...exam, startedAt: exam.startedAt - 61 * 60 * 1000 }), at: Date.now() + 1 };
    s.unsentDrafts.push(key);
    localStorage.setItem("course-progress-v2", JSON.stringify(s));
  });
  await page.reload();
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  check("an expired attempt is submitted", Object.entries((await saved()).drafts).some(([k, d]) => k.endsWith("/submitted") && d.text && JSON.parse(d.text).submitted === true));
  await page.getByRole("button", { name: "See my result" }).click();
  check("a worse attempt doesn't take a pass away", await seen(page.getByRole("heading", { name: "Passed", exact: true })) && await seen(page.getByText("Your latest attempt scored")));
}

/** Text on the page that is hard to read against what lies behind it. */
const paleText = (page) => page.evaluate(() => {
  const at = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { at.clearRect(0, 0, 1, 1); at.fillStyle = c; at.fillRect(0, 0, 1, 1); return [...at.getImageData(0, 0, 1, 1).data]; };
  const light = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const found = new Set();
  for (const e of document.querySelectorAll("body *")) {
    if (e.closest("svg, script") || !e.checkVisibility() || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const layers = []; for (let x = e; x; x = x.parentElement) layers.unshift(rgba(getComputedStyle(x).backgroundColor));
    const over = (a, b) => [0, 1, 2].map((i) => (b[i] * b[3] + a[i] * (255 - b[3])) / 255);
    const back = layers.reduce(over, [255, 255, 255]), [hi, lo] = [light(back), light(over(back, rgba(getComputedStyle(e).color)))].sort((a, b) => b - a);
    if ((hi + 0.05) / (lo + 0.05) < 4.5) found.add(`${((hi + 0.05) / (lo + 0.05)).toFixed(1)} ${e.className || e.tagName}: ${e.textContent.trim().slice(0, 30)}`);
  }
  return [...found].slice(0, 8).join("; ");
});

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
  for (const path of ["today", "progress", "account", "setup", "lessons/1/extra-round-trip"]) {
    await page.goto(`${site}/${path}`);
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`no sideways scrolling on a phone: ${path}`, wide <= 0, `${wide}px`);
    await shot(`phone-${path.replaceAll("/", "-")}`);
  }
  await open("3-round-trip");
  await page.locator("#s3-build .cm-editor").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const drift = await page.evaluate(() => {
    const at = (sel) => [...document.querySelectorAll(`#s3-build ${sel}`)].filter((e) => e.offsetHeight).slice(-1)[0].getBoundingClientRect().bottom;
    return Math.abs(at(".cm-lineNumbers .cm-gutterElement") - at(".cm-line"));
  });
  check("line numbers line up with the code", drift < 4, `${drift}px`);
  for (const part of ["", ...lessonFile("lesson", 101).parts, "evaluation"]) {
    await open(part, 101);
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`no sideways scrolling on a phone: F1 ${part || "overview"}`, wide <= 0, `${wide}px`);
    await shot(`phone-f1-${part || "overview"}`);
  }
  // The narrowest phones
  await page.setViewportSize({ width: 320, height: 640 });
  await open("4-new-things", 101);
  await page.locator(".demo").getByRole("button", { name: "Draw eight pictures" }).click();
  const rowOf = await page.locator(".pictures > *").evaluateAll((l) => l.filter((e) => Math.abs(e.getBoundingClientRect().top - l[0].getBoundingClientRect().top) < 5).length);
  check("at 320 pixels, pictures stand side by side", rowOf >= 2, `${rowOf}`);
  await shot("narrow-pictures");
  await open("6-choosing", 101);
  const bar = await page.locator(".bars td span").first().evaluate((e) => e.parentElement.getBoundingClientRect().width);
  check("at 320 pixels, the bars have room", bar > 180, `${bar}px`);
  await page.locator(".demo").getByRole("slider").first().press("End");
  await page.locator(".demo").getByRole("slider").nth(1).press("End");
  // 5 euros for a mistake has the longest amounts.
  for (let i = 0; i < 2; i++) await page.locator(".demo").getByRole("slider").nth(1).press("ArrowLeft");
  const out = await page.locator(".demo").evaluate((d) => Math.max(...[...d.querySelectorAll(".bars, .bars *")].map((e) => e.getBoundingClientRect().right)) - d.getBoundingClientRect().right);
  check("at 320 pixels, the amounts stay in their box", out <= 0, `${out}px`);
  await shot("narrow-bars");
  // High contrast replaces all background colours, but not what the demos show with them.
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.emulateMedia({ forcedColors: "active" });
  const colour = (loc) => loc.evaluate((e) => getComputedStyle(e).backgroundColor);
  const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check("bars can be seen in high contrast", await colour(page.locator(".bars td span").first()) !== canvas);
  await open("3-layers", 101);
  await page.locator(".demo").getByRole("button", { name: "Left column" }).click();
  const cell = page.locator(".cells button");
  check("lit cells can be seen in high contrast", await colour(cell.nth(0)) !== await colour(cell.nth(1)));
  await shot("high-contrast");
  await page.emulateMedia({ forcedColors: null });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(site);
  await shot("phone-home");
  const links = await page.locator(".home a").evaluateAll((l) => l.map((a) => a.getAttribute("href")));
  check("home leads to F1, to Lesson 1, and to the lessons in their order", links.join() === [101, 1, ...lessons].map((n) => `/lessons/${n}`).join(), links.join());
  const starts = await page.locator(".stages ol").evaluateAll((l) => l.map((o) => [o.closest("section").querySelector("h3").innerText, o.start, o.className]));
  check("the stages are numbered from Lesson 1", starts[0][1] === 1 && starts[0][2] === "track" && starts[1][1] === 0 && starts[2][0].startsWith("Stage 1:") && starts[2][1] === 1 && starts[3][0].startsWith("Stage 2:"), JSON.stringify(starts.slice(0, 4)));
  await page.setViewportSize({ width: 1360, height: 900 });
  // Both themes: all text can be read easily, and a choice is kept
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.getByRole("button", { name: "Change between light and dark" }).click();
    for (const path of ["/", "/today", "/progress", "/account", "/lessons/101", "/lessons/101/2-examples", "/lessons/101/projects", "/lessons/1/1-cannot-know"]) {
      await page.goto(site + path);
      if (/examples|projects/.test(path)) await page.locator(".cm-content").first().waitFor();
      if (path.endsWith("examples") && theme === "light") { await page.locator(".step .option").first().click(); await page.getByRole("button", { name: "Lock in my prediction" }).click().catch(() => {}); }
      const found = await paleText(page);
      check(`text has enough contrast, ${theme}: ${path}`, !found, found);
      check(`the theme is kept, ${theme}: ${path}`, await page.evaluate(() => getComputedStyle(document.body).backgroundColor) === (theme === "dark" ? "rgb(15, 17, 22)" : "rgb(255, 255, 255)"));
    }
    if (theme === "dark") await shot("dark");
  }
  await page.getByRole("button", { name: "Change between light and dark" }).click();
  await open("2-examples", 101);
  await page.locator(".steps-here a").nth(3).click();
  await page.waitForTimeout(500);
  const landed = await page.evaluate(() => [document.getElementById(location.hash.slice(1)).getBoundingClientRect().top - document.querySelector(".top").getBoundingClientRect().bottom, document.querySelector(".steps-here [data-here]")?.getAttribute("href") === location.hash]);
  check("the menu leads to a step, below the top bar, and marks it", landed[0] >= 0 && landed[0] < 120 && landed[1], landed.join());
  // Someone who finished the later lessons before F1 was there
  const score = { version: "A", at: 1, build: 1, debug: 1, explain: 1, quiz: 1, access: true, total: 1, passed: true, failed: [] };
  const done = (lesson) => [
    ...work(lessonFile("lesson", lesson).parts.flatMap((n) => lessonFile(n, lesson).steps)).map((s) => ({ id: `all-${lesson}-${s.id}`, at: 1, day: "2027-03-01", type: s.kind === "code" ? "check" : "answer", key: `${lesson}:${s.id}`, ok: true })),
    { id: `all-${lesson}`, at: 2, day: "2027-03-01", type: "eval", score: { ...score, lesson } }];
  await seed(page, lessons.filter((n) => n < 100).flatMap(done));
  await page.goto(`${site}/today`);
  check("Today names F1 to someone who finished the later lessons", await seen(page.locator("#work").getByRole("link", { name: "Look at F1" })), await page.locator("#main").innerText());
  await open("", 0);
  check("a finished lesson before a finished one leads back to Today", await seen(page.locator("#main").getByRole("link", { name: "Back to Today" })), await page.locator("#main").innerText());
  // Addresses that nobody made
  const answers = await Promise.all(["101/new1", "0x65", "0101", "101.0", "99", "101/6-choosing/more"].map(async (a) => (await page.request.get(`${site}/lessons/${a}`)).status()));
  check("a made-up address is not found", answers.every((a) => a === 404), answers.join());
  await shot("home");
  await open("2-describe");
  await page.waitForTimeout(500);
  await shot("section-2");
}

const lessonFile = (name, lesson = 1) => YAML.parse(readFileSync(`${folder(lesson)}/${name}.yaml`, "utf8"));
const skillCount = lessons.reduce((n, l) => n + lessonFile("reviews", l).length, 0);
/** Results as if these sections had been finished on this day. */
const finishedSections = (day, ...names) => work(names.flatMap((n) => lessonFile(n).steps))
  .map((s, i) => ({ id: `seed-${day}-${s.id}`, at: Date.parse(day) + i, day, type: s.kind === "code" ? "check" : "answer", key: `1:${s.id}`, ok: true }));
const seed = async (page, events) => {
  // A new person in this browser. The script page has none of the site's own code running in it.
  await page.goto(`${site}/py-worker.mjs`);
  await page.context().clearCookies();
  await page.evaluate((events) => localStorage.setItem("course-progress-v2", JSON.stringify({ events, unsent: events.map((e) => e.id) })), events);
};

async function reviews({ page, shot, saved, type, press }) {
  // 8. The right review on the right day
  const bank = lessonFile("reviews");
  const main = page.locator("#main");
  const go = async (day, path = "/today") => { await page.clock.setSystemTime(new Date(`${day}T09:00:00`)); await page.goto(site + path); await main.getByText(/^Loading/).waitFor({ state: "detached" }); };
  const dueCount = async () => Number.parseInt((await page.locator(".count").count()) ? await page.locator(".count").innerText() : "0");
  /** Answers the question on screen and returns its item. */
  const answerOne = async (right = true) => {
    const text = await main.locator("legend").innerText();
    const item = bank.flatMap((k) => k.items.map((i) => ({ ...i, skill: k.id }))).find((i) => i.options && text.replace(/\W+/g, "").startsWith(i.body.replace(/```(text)?/g, "").replace(/\W+/g, "").slice(0, 60)));
    if (!item) throw new Error(`unknown question: ${text}`);
    await main.locator(option(right ? item.answer : (item.answer + 1) % 3)).click();
    await main.getByRole("button", { name: "Check my answer" }).click();
    return item;
  };
  const carryOn = () => main.getByRole("button", { name: /Next question|Finish/ }).click();

  await go("2027-03-01");
  check("a new learner is sent to F1", await seen(main.getByText("Start “Clever without learning”")));
  await seed(page, finishedSections("2027-03-01", "1-cannot-know", "2-describe"));
  await go("2027-03-01");
  check("nothing is due on the day itself", (await dueCount()) === 0 && await main.getByText("tomorrow").count() === 2);
  await go("2027-03-02");
  check("both sections are due the next day", (await dueCount()) === 2);
  await shot("today");
  await main.getByRole("link", { name: "Start your reviews" }).click();
  await page.waitForURL("**/review");
  await main.getByRole("button", { name: "Check my answer" }).waitFor();
  const first = await answerOne();
  check("a right answer explains why", await seen(main.getByText("Correct.", { exact: true })));
  await page.reload();
  const second = await answerOne();
  check("reviews mix the skills, and a reload keeps your place", second.skill !== first.skill && second.id !== first.id);
  await carryOn();
  await main.getByRole("button", { name: /Remind me/ }).click();
  await shot("review");
  const third = await answerOne();
  check("the end of a review says when it comes back", await seen(main.getByText(/You used a reminder.*comes back tomorrow/)), await main.innerText());
  await carryOn();
  await answerOne();
  check("a review passed alone comes back in 3 days", await seen(main.getByText(/comes back in 3 days \(Fri,? 5 Mar\)/)), await main.innerText());
  await carryOn();
  check("the session ends with the results", await seen(main.getByText("Remembered with a reminder")));
  await shot("review-done");
  await go("2027-03-03");
  check("the next day only the reminded skill is due", (await dueCount()) === 1 && await seen(main.locator("#reviews").getByText(bank.find((k) => k.id === third.skill).name)));

  // A coding review, by moving one skill on to its 14-day review
  const done = (item, day) => ({ id: `r-${item}`, at: Date.parse(day), day, type: "review", skill: "1:limits", item, ok: true });
  await seed(page, [...finishedSections("2027-03-01", "1-cannot-know"), done("limits-1", "2027-03-02"), done("limits-2", "2027-03-02"), done("limits-3", "2027-03-05"),
    done("limits-4", "2027-03-05"), done("limits-7", "2027-03-12"), done("limits-8", "2027-03-12")]);
  await go("2027-03-25");
  check("the 14-day review is not early", (await dueCount()) === 0);
  await go("2027-03-26", "/review");
  await press("r-limits-1", "Check");
  await type("r-limits-1", file("r-limits-1", "solution"));
  await press("r-limits-1", "Check");
  check("a coding review passes and returns in 30 days", await seen(main.getByText("comes back in 30 days")), await main.innerText());
  await shot("review-code");
  await go("2027-03-26", "/progress");
  check("progress shows how long it lasted", await seen(main.getByText("14 days", { exact: true })));
  await go("2027-04-25", "/review");
  await main.getByRole("button", { name: "I don’t know" }).click();
  await shot("review-missed");
  await carryOn();
  await answerOne();
  await go("2027-04-25", "/progress");
  check("a missed review shows Needs review", await main.locator(".state.needs-review").count() === 1);
  await shot("progress");
}

async function faults({ page, open, saved, type, press }) {
  // 13. Things that once lost work or broke a page
  const waitSaved = () => page.waitForFunction(() => {
    const s = JSON.parse(localStorage.getItem("course-progress-v2"));
    return s?.owner && !s.unsent.length && !s.unsentDrafts.length && !s.unsentAttempts.length;
  }, null, { timeout: 15000 });
  const fresh = async (text) => {
    await page.goto(`${site}/py-worker.mjs`);
    await page.context().clearCookies();
    await page.evaluate((text) => { localStorage.clear(); if (text) localStorage.setItem("course-progress-v2", text); }, text);
  };
  const html = await (await fetch(`${site}/lessons/1`)).text();
  check("before the page's code loads, Start leads to Section 1", /href="\/lessons\/1\/1-cannot-know"[^>]*>Start Section 1/.test(html));

  await open("1-cannot-know");
  await type("s1-build", 'print("half a pair: \\ud800")\n' + file("s1-build", "solution"));
  await press("s1-build", "Check");
  await waitSaved();
  const { attempts, results } = await (await page.request.get(`${site}/api/export`)).json();
  check("odd characters in the output don't stop saving", attempts.length > 0 && results.some((e) => e.key === "1:s1-build" && e.ok));
  await type("s1-build", 'print("clue 42")\n' + file("s1-build", "starter"));
  await press("s1-build", "Check");
  await page.locator("#s1-build .tests").getByText("What your code printed").first().click();
  check("a failed test shows what the code printed", await seen(page.locator("#s1-build .tests").getByText("clue 42").first()));
  await type("s1-build", 'model.create(system=[{"type": "text", "text": "list as system"}], messages=[{"role": "user", "content": "hi"}])\nmodel.create(messages=[{"role": "user", "content": float("nan")}])');
  await press("s1-build", "Run");
  check("odd requests don't break the page", await seen(page.locator("#s1-build .cm-content")) && await page.getByText("Stopped after 10 seconds").count() === 0);
  check("the way out of the editor is shown", await page.getByText("press Escape and then Tab").first().isVisible());
  check("code blocks can be reached by keyboard", await page.locator(".prose pre:not([tabindex])").count() === 0);

  // Two tabs once froze each other, because every part of a page took in the other tab's text again
  const twin = await page.context().newPage();
  await twin.addInitScript(() => { window.heard = 0; const add = window.addEventListener; window.addEventListener = function (type, ...rest) { if (type === "storage") window.heard++; return add.call(this, type, ...rest); }; });
  await twin.goto(`${site}/lessons/1/1-cannot-know`);
  await twin.locator("#s1-build .cm-content").waitFor();
  const heard = await twin.evaluate(() => window.heard);
  check("a page listens once for changes in another tab", heard === 1, String(heard));
  await twin.close();

  // Another page holds the turn to save and never gives it back
  const stuck = await page.context().newPage();
  await stuck.goto(`${site}/py-worker.mjs`);
  await stuck.evaluate(() => new Promise((ready) => navigator.locks.request("course-sync", () => { ready(); return new Promise(() => {}); })));
  await type("s1-build", "# saved although another page is stuck");
  await page.waitForTimeout(2000);
  check("work is saved although another page never gives up its turn", await page.waitForFunction(() => !JSON.parse(localStorage.getItem("course-progress-v2")).unsentDrafts.length, null, { timeout: 25000 }).then(() => true, () => false));
  await stuck.close();

  // The server refuses one thing, and everything else still gets through
  await page.route("**/api/sync", (r) => (r.request().postData().includes("refuse-this") ? r.fulfill({ status: 400, contentType: "application/json", body: "{}" }) : r.continue()));
  await page.locator("textarea").first().fill("refuse-this please, it can never be stored");
  await page.locator(".option").first().click();
  await page.getByRole("button", { name: "Lock in my prediction" }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("course-progress-v2")).aside.drafts.length === 1, null, { timeout: 15000 });
  await waitSaved();
  const kept = (await (await page.request.get(`${site}/api/export`)).json()).results;
  check("one refused thing doesn't hold up the rest", kept.some((e) => e.type === "answer"));
  await page.unroute("**/api/sync");
  await type("s1-check", `# ${"x".repeat(100_100)}`);
  check("code that is too long is not called saved", await seen(page.locator("#s1-check").getByText("longer than 100,000 characters")));
  await page.getByRole("link", { name: "Not saved to the database" }).click();
  check("Account says that something isn't stored", await seen(page.getByText(/The database can’t store/)));

  // A database that went back in time
  await fresh(JSON.stringify({ events: finishedSections("2027-03-01", "1-cannot-know"), unsent: finishedSections("2027-03-01", "1-cannot-know").map((e) => e.id) }));
  await open("1-cannot-know");
  await waitSaved();
  const bodies = [];
  let told = false;
  await page.route("**/api/sync", async (r) => {
    const answer = await r.fetch();
    const json = await answer.json();
    if (!told) { told = true; json.lost = true; }
    await r.fulfill({ response: answer, json });
    bodies.push(JSON.parse(r.request().postData()));
  });
  await page.reload();
  const total = (await saved()).events.length;
  for (let i = 0; i < 100 && bodies.length < 2; i++) await page.waitForTimeout(100);
  check("after a restore, everything is sent again", bodies[1]?.events.length === total && bodies[0].events.length === 0, bodies.map((b) => b.events.length).join());
  await page.unrouteAll({ behavior: "wait" });

  // Two tabs typing at the same moment
  await fresh();
  await open("1-cannot-know");
  const two = await page.context().newPage();
  await two.goto(`${site}/lessons/1/2-describe`);
  await two.locator("#s2-build .cm-content").waitFor();
  const [a, b] = ["abcdefghijklmnopqrstuvwxyz0123456789", "ZYXWVUTSRQPONMLKJIHGFEDCBA9876543210"];
  await type("s1-build", "# "); await two.locator("#s2-build .cm-content").click(); await two.keyboard.press("ControlOrMeta+a");
  await page.locator("#s1-build .cm-content").click(); await page.keyboard.press("ControlOrMeta+a");
  await Promise.all([page.keyboard.type(a, { delay: 5 }), two.keyboard.type(b, { delay: 5 })]);
  const complete = (d) => d["1:s1-build"]?.text === a && d["1:s2-build"]?.text === b;
  let drafts = (await saved()).drafts;
  for (let i = 0; i < 100 && !complete(drafts); i++) { await page.waitForTimeout(100); drafts = (await saved()).drafts; }
  check("two tabs typing at once lose nothing", complete(drafts), JSON.stringify(drafts));
  await two.close();

  // Damaged data in the browser
  for (const [what, text] of [["not JSON", "{oops"], ["wrong shapes", '{"events":[null,{"id":"x","at":1,"day":"2027-02-31","type":"review","skill":"1:limits","item":"limits-1","ok":true}],"drafts":{"$exam":{"text":"{","at":1},"1:s1-build":7},"unsent":"x"}']]) {
    await fresh(text);
    for (const path of ["today", "progress", "lessons/1/evaluation"]) {
      await page.goto(`${site}/${path}`);
      check(`damaged data (${what}) doesn't break ${path}`, await seen(page.locator("#main h1").first()) && await page.getByText("couldn’t load").count() === 0 && await page.getByText("couldn't load").count() === 0);
    }
  }

  // The question under a ticket would give its cause away
  await fresh();
  await open("debug");
  check("the cause of a ticket stays hidden until it is fixed", await seen(page.locator("#debug-1").getByText("once your fix passes")) && await page.getByText("a default hid it").count() === 0);

  // Giving up on a review while a check is still running
  const done = (item, day) => ({ id: `r-${item}`, at: Date.parse(day), day, type: "review", skill: "1:limits", item, ok: true });
  await seed(page, [...finishedSections("2027-03-01", "1-cannot-know"), done("limits-1", "2027-03-02"), done("limits-2", "2027-03-02"), done("limits-3", "2027-03-05"),
    done("limits-4", "2027-03-05"), done("limits-7", "2027-03-12"), done("limits-8", "2027-03-12")]);
  await page.clock.setSystemTime(new Date("2027-03-26T09:00:00"));
  await page.goto(`${site}/review`);
  await type("r-limits-1", file("r-limits-1", "solution"));
  await page.locator("#r-limits-1 .actions").getByRole("button", { name: "Check", exact: true }).click();
  await page.getByRole("button", { name: /I can’t solve this/ }).click();
  await page.locator("#r-limits-1 .output h4").waitFor({ timeout: 60000 });
  await page.waitForTimeout(300);
  check("giving up on a review can't turn into a pass", await seen(page.getByText("Not this time.")) && (await saved()).events.filter((e) => e.type === "review" && e.item === "r-limits-1").length === 1);
}

async function oldProgress({ page, open, saved }) {
  // 9. Work saved by the first version of the site
  await page.goto(`${site}/py-worker.mjs`);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("course-progress-v1", JSON.stringify({ steps: { "s1-build": { done: true, ok: true, attempts: 2 }, "s1-break": { done: true, attempts: 0, hints: 1, helped: true }, "1-cannot-know-0": { done: true, picked: 0, ok: false } },
      drafts: { "s1-build": "print('my old code')" }, exam: null, evals: [] }));
  });
  await open("1-cannot-know");
  await page.locator("#s1-build .cm-content").waitFor();
  check("older progress is carried over", await seen(page.locator("#s1-build").getByText("Passed without help")) && await seen(page.locator("#s1-break").getByText("Passed with help"))
    && await seen(page.getByText("my old code")) && await seen(page.getByText("Not quite.")));
}

async function accounts({ page, shot, type, press }) {
  // 10. One account on two devices
  const name = `test-${Date.now().toString(36)}`, password = "a long password";
  const other = await learner();
  const form = async (p, title, who = name, word = password) => {
    await p.goto(`${site}/account`);
    const f = p.locator("form").filter({ has: p.getByRole("heading", { name: title }) });
    await f.getByLabel("Name").fill(who);
    await f.getByLabel("Password").fill(word);
    await f.getByRole("button").click();
  };
  const savedText = (p) => p.getByText("Everything is saved to your account.").waitFor({ timeout: 15000 });
  await page.goto(site);
  await seed(page, finishedSections("2027-03-01", "1-cannot-know"));
  await page.goto(`${site}/account`);
  await shot("account");
  await form(page, "Create an account");
  await savedText(page);
  await form(other.page, "Sign in", name, "the wrong password");
  check("a wrong password is refused", await other.page.getByText("don't match").waitFor().then(() => true));
  await form(other.page, "Sign in");
  await savedText(other.page);
  await other.page.goto(`${site}/progress`);
  check("work done before signing up reaches a second device", await seen(other.page.getByText("Practising", { exact: true }).first()));
  await page.goto(`${site}/lessons/1/2-describe`);
  await type("s2-build", "# written on the first device");
  await page.waitForResponse((r) => r.url().endsWith("/api/sync") && r.ok());
  await other.page.goto(`${site}/lessons/1/2-describe`);
  check("code follows the learner", await other.page.getByText("written on the first device").waitFor({ timeout: 10000 }).then(() => true, () => false));

  await page.context().setOffline(true);
  await type("s2-build", "# written offline");
  await page.getByRole("link", { name: /not synced/ }).waitFor({ timeout: 10000 });
  await page.context().setOffline(false);
  await page.getByRole("link", { name, exact: true }).waitFor({ timeout: 10000 });
  // The other device fetches once when it opens, so everything has to be there by then.
  await page.waitForFunction(() => { const s = JSON.parse(localStorage.getItem("course-progress-v2")); return !s.unsentDrafts.length && Object.values(s.drafts).some((d) => d.text?.includes("written offline")); }, null, { timeout: 30000 });
  await other.page.reload();
  check("work done offline is sent later", await other.page.getByText("written offline").waitFor({ timeout: 10000 }).then(() => true, () => false));

  const cookie = (await page.context().cookies()).find((c) => c.name === "session");
  check("the session cookie is hidden from scripts", cookie.httpOnly && cookie.sameSite === "Lax");
  const post = (headers) => fetch(`${site}/api/session`, { method: "DELETE", headers: { cookie: `session=${cookie.value}`, ...headers }, body: "{}" });
  check("requests from other sites are refused", (await post({ origin: "https://evil.example" })).status === 403 && (await post({})).status === 403);

  await page.goto(`${site}/account`);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("heading", { name: "Create an account" }).waitFor();
  check("signing out clears this browser", await page.evaluate(() => !localStorage.getItem("course-progress-v2").includes("seed-")));
  await form(page, "Create an account", `${name}-b`);
  await savedText(page);
  await page.goto(`${site}/progress`);
  await page.locator(".state").first().waitFor();
  check("the next person starts with nothing", await page.getByText("Not started", { exact: true }).count() === skillCount);
  await page.goto(`${site}/account`);
  await page.getByText("Delete my account", { exact: true }).first().click();
  await page.getByLabel("Your password").fill(password);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("heading", { name: "Create an account" }).waitFor();
  await form(page, "Sign in", `${name}-b`);
  check("a deleted account is gone", await page.getByText("don't match").waitFor().then(() => true));

  // The database no longer knows this person, as after restoring a copy from before they signed up. The other device still has their work.
  await form(page, "Sign in");
  await savedText(page);
  const third = await learner();
  await form(third.page, "Sign in");
  await savedText(third.page);
  // A fourth device whose person says no to adding its work.
  const fourth = await browser.newContext(), no = await fourth.newPage();
  await form(no, "Sign in");
  await savedText(no);
  await page.getByText("Delete my account", { exact: true }).first().click();
  await page.getByLabel("Your password").fill(password);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("heading", { name: "Create an account" }).waitFor();
  await other.page.goto(`${site}/account`);
  await other.page.getByText("it no longer works").click();
  const again = other.page.locator("form").filter({ has: other.page.getByRole("heading", { name: "Create my account again" }) });
  await again.getByLabel("Password").fill(password);
  await shot("account-again", other.page);
  await again.getByRole("button").click();
  await savedText(other.page);
  const back = await (await other.page.request.get(`${site}/api/export`)).json();
  check("an account that the database lost can be made again, with its work", back.name === name && back.results.length > 0 && back.drafts.some((d) => d.text?.includes("written offline")), JSON.stringify(back).slice(0, 300));
  // The third device has newer work, and signs in to the account that was made again.
  await third.page.goto(`${site}/lessons/1/1-cannot-know`);
  await third.type("s1-build", "# only on the third device");
  await third.page.goto(`${site}/account`);
  await third.page.getByText("it no longer works").click();
  const password3 = third.page.getByLabel("Password").first();
  await password3.fill(password);
  await third.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await third.page.waitForTimeout(3000);
  const look = async () => { await third.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await third.page.waitForTimeout(1500); };
  await third.page.route("**/api/**", (r) => r.abort());
  await look();
  await third.page.unroute("**/api/**");
  await look();
  check("the form for signing in again keeps what is typed, also when the connection drops", await password3.inputValue() === password && await third.page.getByText("Create my account again").isVisible());
  const questions = [], answers = [false, false, false, true];
  no.on("dialog", (d) => { questions.push(d.message()); if (answers.shift()) d.accept(); else d.dismiss(); });
  const local = () => no.evaluate(() => { const s = JSON.parse(localStorage.getItem("course-progress-v2")); return { owner: s.owner.id, results: s.events.length }; });
  const before = await local();
  await Promise.all([no.waitForResponse((r) => r.request().method() === "DELETE" && r.url().endsWith("/api/session")), form(no, "Sign in")]);
  check("saying no twice keeps the work here and signs out", before.results > 0 && JSON.stringify(await local()) === JSON.stringify(before) && !(await fourth.cookies()).some((c) => c.value));
  await form(no, "Sign in");
  await savedText(no);
  const after = await local();
  check("the earlier work can be removed instead", questions.length === 4 && after.owner !== before.owner, JSON.stringify([before, after]));
  await fourth.close();
  const asked = [];
  third.page.on("dialog", (d) => asked.push(d.message()));
  await password3.press("Enter");
  await savedText(third.page);
  const joined = await (await third.page.request.get(`${site}/api/export`)).json();
  check("signing in to an account that was made again asks, and then keeps this device's work", asked.length === 1 && asked[0].includes("made again") && joined.drafts.some((d) => d.text?.includes("only on the third device")) && joined.results.length > 0
    && (await third.saved()).drafts["1:s1-build"].text.includes("only on the third device"), JSON.stringify(joined.drafts));
  await other.page.goto(`${site}/account`);
  await savedText(other.page);
  await other.page.getByText("Delete my account", { exact: true }).first().click();
  await other.page.getByLabel("Your password").fill(password);
  await other.page.getByRole("button", { name: "Delete my account" }).click();
  await other.page.getByRole("heading", { name: "Create an account" }).waitFor();
}

/** An evaluation of one lesson must never erase one of another. */
async function twoEvaluations({ page, open, type, saved, shot }) {
  await open("evaluation", 1);
  await page.getByRole("button", { name: "Start the evaluation" }).click();
  await type("eval-a-build", "kept = 1");
  await page.locator("textarea").first().fill("My first answer");
  await page.waitForTimeout(300);
  await open("evaluation", 0);
  const start = page.getByRole("button", { name: "Start the evaluation" });
  check("a second evaluation can't start while one is open", await seen(page.getByText("The Lesson 1 evaluation is still open, and its clock is running.")) && await start.isDisabled());
  await shot("second-evaluation");
  await page.getByRole("link", { name: "Go to that evaluation" }).click();
  await page.waitForURL("**/lessons/1/evaluation");
  check("the open evaluation keeps its answers and code", await page.locator("textarea").first().inputValue() === "My first answer" && Object.entries((await saved()).drafts).some(([k, d]) => k.endsWith(":1:eval-a-build") && d.text === "kept = 1"));
}

/** Evaluations on two devices, with and without a connection. */
async function evaluationsOnTwoDevices({ page, open, shot, type }) {
  const name = `exam-${Date.now().toString(36)}`, other = await learner(), phone = other.page;
  const signIn = async (p, title) => {
    await p.goto(`${site}/account`);
    const f = p.locator("form").filter({ has: p.getByRole("heading", { name: title }) });
    await f.getByLabel("Name").fill(name);
    await f.getByLabel("Password").fill("a long password");
    await f.getByRole("button").click();
    await p.getByText("Everything is saved to your account.").waitFor({ timeout: 15000 });
  };
  await signIn(page, "Create an account");
  await signIn(phone, "Sign in");
  const begin = (p, button = "Start the evaluation") => p.getByRole("button", { name: button }).click();
  const box = (p, i) => p.locator('textarea[id^="explain-"]').nth(i);
  const holds = (p, i, text) => p.waitForFunction(([i, text]) => document.querySelector(`#explain-${i}`)?.value === text, [i, text], { timeout: 20000 }).then(() => true, () => false);
  const allSaved = (p) => p.waitForFunction(() => !JSON.parse(localStorage.getItem("course-progress-v2")).unsentDrafts.length);
  const write = async (p, i, text) => { await box(p, i).fill(text); await allSaved(p); };
  const submit = async (p) => { await p.getByRole("button", { name: "Submit" }).click(); await p.getByText("Mark your explanations").waitFor({ timeout: 60000 }); };

  const share = (p, part) => p.getByRole("row", { name: new RegExp(`^${part}`) }).locator("td").nth(2).innerText();

  // Two different lessons
  await other.open("evaluation", 0);
  await phone.getByRole("button", { name: "Start the evaluation" }).waitFor();
  await open("evaluation", 1);
  await begin(page);
  await write(page, 0, "Laptop");
  await begin(phone);
  check("another device doesn't start an evaluation while one is open", await seen(phone.getByText("The Lesson 1 evaluation is still open, and its clock is running.")));
  await phone.goto(`${site}/today`);
  check("Today links to the open evaluation", await phone.locator("#exam").getByRole("link").getAttribute("href") === "/lessons/1/evaluation");

  // The same evaluation on both
  await phone.getByRole("link", { name: "Go to that evaluation" }).click();
  check("another device carries on with the same evaluation", await holds(phone, 0, "Laptop"));
  await write(phone, 1, "Phone");
  await phone.locator("fieldset").first().locator(option(0)).click();
  await allSaved(phone);
  // The first page hasn't been told yet, and changes its own answer.
  await write(page, 0, "Laptop, and more");
  check("answers from two devices are combined", await holds(page, 1, "Phone") && await page.locator("fieldset").first().locator("input").first().isChecked() && await holds(phone, 0, "Laptop, and more") && await holds(phone, 1, "Phone"));
  await type("eval-a-build", "kept = 1");
  await allSaved(page);

  // Time runs out on one device, which has to fetch the other one's latest answer first.
  await box(phone, 1).fill("Phone, just now");
  const quiz = lessonFile("evaluation").versions[0].quiz, answerAll = async (p, list) => { for (const [i, q] of list.entries()) await p.locator("fieldset").nth(i).locator(option(q.answer)).click(); };
  await answerAll(phone, quiz);
  await allSaved(phone);
  await submit(page);
  check("what the other device wrote is submitted too", await seen(page.locator("blockquote").getByText("Phone, just now")));
  await begin(page, "See my result");
  await page.getByRole("heading", { name: /Not passed yet/ }).waitFor();
  check("answers given just before on the other device are graded", await share(page, "Questions") === "100%", await share(page, "Questions"));
  await phone.locator("textarea").first().fill("Too late", { timeout: 1000 }).catch(() => {});
  check("the other device says that the evaluation is finished", await phone.getByText("This evaluation was finished in another window or on another device.").waitFor({ timeout: 20000 }).then(() => true, () => false));
  await phone.waitForTimeout(2500);
  await page.reload();
  check("a finished evaluation stays finished", await seen(page.getByRole("button", { name: "Start the other version" })) && await page.locator("textarea").count() === 0);
  // The next version follows the last result, also when that came from another device after this page was opened.
  await open("evaluation", 0);
  await other.open("evaluation", 0);
  await phone.getByRole("button", { name: "Start the evaluation" }).waitFor();
  await begin(page);
  await box(page, 0).waitFor();
  await submit(page);
  await begin(page, "See my result");
  await page.getByRole("heading", { name: /Not passed yet/ }).waitFor();
  await allSaved(page);
  await page.waitForFunction(() => !JSON.parse(localStorage.getItem("course-progress-v2")).unsent.length);
  await phone.getByRole("button", { name: /^Start the/ }).click();
  check("the other version follows a result from another device", await seen(phone.locator("#eval-b-build")));
  await allSaved(phone);
  // This page still shows its result and hasn't been told.
  await begin(page, "Start the other version");
  // A sync may take 15 seconds and is repeated after 20. If the news came before the click, the page offers to go on instead.
  const already = page.getByText("This evaluation was already open in another window or on another device"), goOnWith = page.getByRole("button", { name: "Go on with the other evaluation" });
  const told = await already.or(goOnWith).first().waitFor({ timeout: 45000 }).then(() => true, () => false);
  check("it says that the evaluation was already open", told, told ? "" : await page.locator("#main").innerText());
  if (await goOnWith.count()) await goOnWith.click();
  await submit(page);
  await begin(page, "See my result");
  await page.getByRole("heading", { name: /Not passed yet/ }).waitFor();

  await page.waitForFunction(() => { const s = JSON.parse(localStorage.getItem("course-progress-v2")); return !s.unsent.length && !s.unsentDrafts.length; });

  // This device asked for news just before the other one started an evaluation. That old answer must not count.
  await other.open("evaluation", 0);
  await phone.getByRole("button", { name: /^Start the/ }).waitFor();
  await phone.waitForTimeout(2500);
  let release, asked = false;
  const held = new Promise((r) => { release = r; });
  await phone.route("**/api/sync", async (r) => { if (asked) return r.continue(); asked = true; const old = await r.fetch(); await held; await r.fulfill({ response: old }); });
  await phone.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  while (!asked) await phone.waitForTimeout(50);
  await phone.waitForTimeout(1000);
  await open("evaluation", 101);
  await begin(page);
  await write(page, 0, "Started in between");
  await phone.getByRole("button", { name: /^Start the/ }).click();
  await phone.waitForTimeout(500);
  release();
  check("an old answer from the database doesn't let a second evaluation start", await seen(phone.getByText("The F1 evaluation is still open, and its clock is running.")) && await box(phone, 0).count() === 0, await phone.locator("#main").innerText());
  await phone.unroute("**/api/sync");
  await submit(page);
  await begin(page, "See my result");
  await page.getByRole("heading", { name: /Not passed yet/ }).waitFor();
  await allSaved(page);
  await phone.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.waitForFunction(() => !JSON.parse(localStorage.getItem("course-progress-v2")).unsent.length);

  // Without a connection it can't know, so it says so, and both are kept.
  await other.open("evaluation", 1);
  await phone.getByRole("button", { name: "Start the other version" }).waitFor();
  await phone.waitForTimeout(1000);
  await phone.context().setOffline(true);
  await begin(phone, "Start the other version");
  const unreachable = phone.getByText("The database can’t be reached.");
  const shown = await seen(unreachable);
  await phone.context().setOffline(false);
  check("the message goes away once saving works again", shown && await unreachable.waitFor({ state: "detached", timeout: 30000 }).then(() => true, () => false));
  await phone.context().setOffline(true);
  await open("evaluation", 1);
  await begin(page, "Start the other version");
  await write(page, 0, "First, with a connection");
  await begin(phone, "Start the other version");
  check("without a connection it says what it can't see", await seen(phone.getByText("The database can’t be reached.")) && await box(phone, 0).count() === 0);
  await begin(phone, "Start anyway");
  await box(phone, 0).fill("Second, without a connection");
  await phone.context().setOffline(false);
  check("two evaluations started on two devices are both kept", await phone.getByText("You started this evaluation twice").waitFor({ timeout: 30000 }).then(() => true, () => false) && await holds(phone, 0, "Second, without a connection"));
  await page.reload();
  check("the first device keeps its own evaluation", await seen(page.getByText("You started this evaluation twice")) && await holds(page, 0, "First, with a connection"));
  await shot("evaluation-twice");
  const all = JSON.stringify(await (await page.request.get(`${site}/api/export`)).json());
  check("the database holds both", all.includes("First, with a connection") && all.includes("Second, without a connection"));
  await page.getByRole("button", { name: "Show the possible causes" }).click();
  await submit(page);
  await begin(page, "See my result");
  check("the result comes first, then the other evaluation", await seen(page.getByRole("heading", { name: /Not passed yet/ })) && await box(page, 0).count() === 0);
  await shot("evaluation-other");
  await begin(page, "Go on with the other evaluation");
  check("the other one follows, with its causes hidden", await holds(page, 0, "Second, without a connection") && await seen(page.getByRole("button", { name: "Show the possible causes" })));
  await submit(page);
  await begin(page, "See my result");
  await page.getByRole("heading", { name: /Not passed yet/ }).waitFor();

  // Leaving while it checks cancels the start.
  await page.route("**/api/sync", async (r) => { await new Promise((ok) => setTimeout(ok, 2500)); await r.continue().catch(() => {}); });
  const begunBefore = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("course-progress-v2")).drafts).filter((k) => k.startsWith("$exam")).length);
  await begin(page, /^Start the/);
  await page.locator(".lesson-nav a").nth(1).click();
  await page.waitForTimeout(5000);
  check("leaving the page cancels the start", await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("course-progress-v2")).drafts).filter((k) => k.startsWith("$exam")).length) === begunBefore);
  await page.unroute("**/api/sync");

  // Signed out
  await open("evaluation", 0);
  await page.getByRole("button", { name: /^Start the/ }).waitFor();
  await page.waitForTimeout(1000);
  await page.context().clearCookies();
  await begin(page, /^Start the/);
  check("someone who was signed out can sign in first", await seen(page.getByText("You have been signed out.")) && await seen(page.locator("#main").getByRole("link", { name: "Sign in" })));
}

/** The partly written version, where a task offers it from the start. */
async function partlyWritten({ page, open, press }) {
  for (const [part, id] of [["1-learning", "s1-build"], ["5-meaning", "s5-attend"]]) {
    await open(part, 0);
    const task = page.locator(`#${id}`), code = () => task.locator(".cm-content").innerText();
    await task.getByRole("button", { name: "Start from the partly written version" }).click();
    check(`${id} offers the partly written version at once`, await seen(task.getByText("with your own code.")) && (await code()).includes("___"));
    await task.getByRole("button", { name: "Reset", exact: true }).click();
    check(`${id}: after Reset it can be opened again`, await seen(task.getByRole("button", { name: "Open the partly written version again" })) && await task.getByText("with your own code.").count() === 0);
    await task.getByRole("button", { name: "Open the partly written version again" }).click();
    check(`${id}: it opens again`, await seen(task.getByText("with your own code.")) && (await code()).includes("___"));
  }
  // After version B, "Explain" leads to the skill that this version tested.
  const score = { lesson: 0, version: "B", at: 1, build: 1, debug: 1, explain: 0, quiz: 1, access: true, total: 0.8, passed: false, failed: [] };
  await seed(page, [{ id: "seed-eval", at: Date.now(), day: "2027-03-01", type: "eval", score }]);
  await open("evaluation", 0);
  check("the result of version B leads to its own practice", await page.getByRole("row", { name: /Explain/ }).getByRole("link").getAttribute("href") === "/lessons/0/3-next-word");
  // Tables fit on a narrow phone
  await page.setViewportSize({ width: 360, height: 780 });
  for (const part of lessonFile("lesson", 0).parts) {
    await open(part, 0);
    await page.locator("#main h1").waitFor();
    await page.waitForTimeout(400);
    const cut = await page.evaluate(() => [...document.querySelectorAll("#main table")].filter((t) => t.offsetHeight && t.offsetWidth > (t.closest(".scroll") ?? t.parentElement).clientWidth + 1).map((t) => t.innerText.slice(0, 40)));
    check(`no table is cut off at 360 pixels in ${part}`, !cut.length, cut.join(" | "));
  }
}

/** One evaluation is submitted, or finished, on two devices. The first counts, and the other device says so. */
async function submittedTwice({ page, open }) {
  const name = `twice-${Date.now().toString(36)}`, other = await learner(), phone = other.page;
  for (const [p, title] of [[page, "Create an account"], [phone, "Sign in"]]) {
    await p.goto(`${site}/account`);
    const f = p.locator("form").filter({ has: p.getByRole("heading", { name: title }) });
    await f.getByLabel("Name").fill(name);
    await f.getByLabel("Password").fill("a long password");
    await f.getByRole("button").click();
    await p.getByText("Everything is saved to your account.").waitFor({ timeout: 15000 });
  }
  const press = (p, button) => p.getByRole("button", { name: button }).click();
  const idle = (p) => p.waitForFunction(() => { const s = JSON.parse(localStorage.getItem("course-progress-v2")); return !s.unsent.length && !s.unsentDrafts.length; }, null, { timeout: 30000 });
  const share = (p, part) => p.getByRole("row", { name: new RegExp(`^${part}`) }).locator("td").nth(2).innerText();
  const marking = (p) => p.getByRole("heading", { name: "Mark your explanations" }).waitFor({ timeout: 60000 });
  const says = (p, text) => p.getByText(text).waitFor({ timeout: 30000 }).then(() => true, () => false);
  const both = async () => {
    await open("evaluation", 0);
    await press(page, /^Start the/);
    await page.locator("#explain-0").fill("Written before");
    await idle(page);
    await other.open("evaluation", 0);
    await phone.locator("#explain-0").waitFor();
    // Python has to be loaded before the connection goes.
    await phone.locator(".code-step").first().getByRole("button", { name: "Run" }).click();
    await phone.locator(".code-step .output h4").first().waitFor({ timeout: 60000 });
    await idle(phone);
  };

  const tickAll = async (p) => { for (const tick of await p.locator(".why input").all()) await tick.check(); };
  const falseNews = (p) => p.getByText(/on another device|in two places|on two devices|Not part of what you submitted/).count();
  const exported = async () => JSON.stringify(await (await page.request.get(`${site}/api/export`)).json());

  // Without a connection nothing is submitted, and nothing that was written is lost.
  await both();
  await phone.context().setOffline(true);
  await phone.locator("#explain-1").fill("Only on the phone");
  await phone.locator("#eval-a-build .cm-content").click();
  await phone.keyboard.type("typed_on_phone = 1");
  for (const [i, q] of lessonFile("evaluation", 0).versions[0].quiz.entries()) await page.locator("fieldset").nth(i).locator(option(q.answer)).click();
  await press(phone, "Submit");
  check("without a connection it isn't submitted, and the page says so", await says(phone, "To submit them, this page needs a connection.") && await phone.locator("#explain-1").inputValue() === "Only on the phone");
  await press(page, "Submit");
  await page.getByText("Running the hidden tests").waitFor();
  check("nothing can be changed while the tests run", await page.evaluate(() => !!document.querySelector("#explain-0").closest("[inert]")));
  await marking(page);
  await idle(page);
  await phone.context().setOffline(false);
  await marking(phone);
  const kept = phone.locator(".panel").filter({ hasText: "Not part of what you submitted" });
  check("what wasn't submitted is shown", await says(phone, "Not part of what you submitted") && (await kept.innerText()).includes("Only on the phone") && (await kept.locator("pre").textContent()).includes("typed_on_phone"));
  await phone.context().setOffline(true);
  await tickAll(phone);
  await press(phone, "See my result");
  check("without a connection it isn't finished either", await says(phone, "To see your result, this page needs a connection."));
  await phone.context().setOffline(false);
  await idle(phone);
  await press(phone, "See my result");
  await phone.getByRole("heading", { name: /assed/ }).first().waitFor();
  check("the first submission is the one that is graded", await share(phone, "Questions") === "100%", await share(phone, "Questions"));
  await idle(phone);
  if (await page.getByRole("button", { name: "See my result" }).count()) await press(page, "See my result").catch(() => {});
  check("a device that finishes second shows the first result", await says(page, "This evaluation was finished in another window or on another device.") && await share(page, "Explain") === await share(phone, "Explain"));
  await phone.reload();
  check("what wasn't submitted is kept after the result", await says(phone, "Not part of what you submitted"));
  const all = await exported();
  check("the download has it too, with a true date", all.includes("Only on the phone") && all.includes("typed_on_phone") && !all.includes("+2554"));

  // Another result was saved first, at the same moment.
  await both();
  await press(page, "Submit");
  await marking(page);
  await idle(page);
  await marking(phone);
  await tickAll(phone);
  await idle(phone);
  await page.waitForFunction(() => document.querySelector(".why input")?.checked, null, { timeout: 20000 });
  let hold = false, release;
  const held = new Promise((ok) => { release = ok; });
  await phone.route("**/api/sync", async (r) => { if (r.request().postData().includes('"type":"eval"')) { hold = true; await held; } await r.continue().catch(() => {}); });
  // The laptop unticks most points and finishes, while the phone's result is on its way.
  await press(phone, "See my result");
  await phone.getByRole("heading", { name: /assed/ }).first().waitFor();
  while (!hold) await phone.waitForTimeout(50);
  await page.waitForTimeout(500);
  for (const tick of (await page.locator(".why input").all()).slice(1)) await tick.uncheck();
  await press(page, "See my result");
  await page.getByRole("heading", { name: /assed/ }).first().waitFor();
  await idle(page);
  release();
  check("a result that is replaced says why", await says(phone, "The other result was saved first") && await share(phone, "Explain") === await share(page, "Explain"), `${await share(phone, "Explain")} ${await share(page, "Explain")}`);
  await page.reload();
  await page.getByRole("heading", { name: /assed/ }).first().waitFor();
  check("the device whose result counts is told nothing", await falseNews(page) === 0);
  await phone.close();

  // One device, one evaluation after another
  await press(page, /^Start the/);
  await page.locator("#explain-0").fill("Alone");
  await press(page, "Submit");
  await marking(page);
  const early = await falseNews(page);
  await tickAll(page);
  await press(page, "See my result");
  await page.getByRole("heading", { name: /assed/ }).first().waitFor();
  check("someone with one device never reads about another", early + await falseNews(page) === 0);

  // Time runs out without a connection.
  await press(page, /^Start the/);
  await page.locator("#explain-0").fill("Until the end");
  await idle(page);
  await page.context().setOffline(true);
  await page.clock.install();
  await page.clock.fastForward("01:01:00");
  check("when time runs out without a connection, it waits", await says(page, "They are submitted as soon as there is a connection."));
  await page.evaluate(() => { window.said = 0; new MutationObserver(() => { if (document.body.innerText.includes("Running the hidden tests")) window.said++; }).observe(document.body, { childList: true, subtree: true }); });
  for (let i = 0; i < 3; i++) { await page.clock.fastForward("00:06"); await page.waitForTimeout(300); }
  check("while it waits, it doesn't say that tests run", await page.evaluate(() => window.said) === 0);
  await page.context().setOffline(false);
  await page.clock.fastForward("00:10");
  check("it is submitted as soon as there is one", await marking(page).then(() => true, () => false) && await page.locator("blockquote").first().innerText() === "Until the end");
}

/** The connection goes at the worst moments, for someone who is signed in. */
async function connectionLost({ page, open, press: pressIn }) {
  const name = `lost-${Date.now().toString(36)}`, other = await learner(), phone = other.page;
  const signIn = async (p, title) => {
    await p.goto(`${site}/account`);
    const f = p.locator("form").filter({ has: p.getByRole("heading", { name: title }) });
    await f.getByLabel("Name").fill(name);
    await f.getByLabel("Password").fill("a long password");
    await f.getByRole("button").click();
    await p.getByText("Everything is saved to your account.").waitFor({ timeout: 15000 });
  };
  await signIn(page, "Create an account");
  await signIn(phone, "Sign in");
  const press = (p, button) => p.getByRole("button", { name: button }).click();
  const says = (p, text) => p.getByText(text).first().waitFor({ timeout: 30000 }).then(() => true, () => false);
  const marking = (p) => p.getByRole("heading", { name: "Mark your explanations" }).waitFor({ timeout: 60000 });
  const result = (p) => p.getByRole("heading", { name: /^(Passed|Not passed)/ }).waitFor();
  const idle = (p) => p.waitForFunction(() => { const s = JSON.parse(localStorage.getItem("course-progress-v2")); return !s.unsent.length && !s.unsentDrafts.length; }, null, { timeout: 30000 });
  const submitted = (p) => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("course-progress-v2")).drafts).some((k) => k.endsWith("/submitted")));
  const share = (p, part) => p.getByRole("row", { name: new RegExp(`^${part}`) }).locator("td").nth(2).innerText();

  await open("evaluation", 0);
  check("someone who is signed in reads that a connection is needed", await says(page, "You need a connection to submit and to see your result."));
  await press(page, /^Start the/);
  await page.locator("#explain-0").fill("Laptop");
  await page.locator("#explain-1").fill("Laptop too");
  await pressIn("eval-a-build", "Run");
  await idle(page);
  await other.open("evaluation", 0);
  await phone.locator("#explain-0").waitFor();

  // It goes while the hidden tests run.
  let tests = false;
  await page.route("**/api/sync", (r) => (tests ? r.abort() : r.continue()));
  await page.evaluate(() => { const post = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...rest) { window.tests = true; return post.call(this, m, ...rest); }; });
  page.waitForFunction(() => window.tests, null, { polling: 5 }).then(() => { tests = true; });
  await press(page, "Submit");
  check("a connection that goes while the tests run stops the submission", await says(page, "To submit them, this page needs a connection.") && !(await submitted(page)));
  tests = false;
  await page.unroute("**/api/sync");
  await page.reload();
  await page.locator("#explain-0").waitFor();

  // It goes with the request that carries the submission. The other device submits its own meanwhile.
  await page.route("**/api/sync", (r) => (tests ||= r.request().postData().includes("/submitted")) ? r.abort() : r.continue());
  await press(page, "Submit");
  check("a submission that isn't saved yet can't be marked", await says(page, "Saving what you submitted") && await says(page, "To see your result, this page needs a connection.") && await page.getByRole("button", { name: "See my result" }).count() === 0);
  await page.reload();
  check("after a reload it still says why it isn't saved", await says(page, "The database can’t be reached.") && await says(page, "Saving what you submitted"));
  await phone.locator("#explain-0").fill("Phone");
  for (const [i, q] of lessonFile("evaluation", 0).versions[0].quiz.entries()) await phone.locator("fieldset").nth(i).locator(option(q.answer)).click();
  await phone.locator("#eval-a-build .cm-content").click();
  await phone.keyboard.type("only_on_phone = 1");
  await phone.locator("#explain-1").fill("Phone too");
  await press(phone, "Submit");
  await marking(phone);
  for (const tick of await phone.locator(".why input").all()) await tick.check();
  await press(phone, "See my result");
  await result(phone);
  await idle(phone);
  await page.unroute("**/api/sync");
  await page.reload();
  await result(page);
  await idle(page);
  const kept = await page.locator(".panel").filter({ hasText: "Not part of what you submitted" }).innerText();
  check("what wasn't graded is named, and not what was", await share(page, "Explain") === "100%" && kept.includes("Laptop too") && !kept.includes("Phone") && !/options? w|Code:/.test(kept), kept);

  // Slow, while the result is asked for
  await press(phone, /^Start the/);
  await phone.locator("#explain-0").fill("https://platform.example.com/docs/en/build-with-models/context-windows");
  await press(phone, "Submit");
  await marking(phone);
  await phone.setViewportSize({ width: 320, height: 700 });
  check("a long address doesn't make the page scroll sideways", await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const tick of await phone.locator(".why input").all()) await tick.check();
  await idle(phone);
  let asked = 0;
  await phone.route("**/api/sync", async (r) => { asked++; await new Promise((ok) => setTimeout(ok, 1500)); await r.continue().catch(() => {}); });
  await press(phone, "See my result");
  // Once the result is there, no marks are left on the page.
  const locked = () => phone.evaluate(() => [...document.querySelectorAll(".why")].every((w) => w.closest("[inert]")));
  check("it says at once that it checks the connection", await phone.getByText("Checking your connection…").waitFor({ timeout: 1000 }).then(() => true, () => false));
  const states = [];
  while (!(await phone.getByRole("heading", { name: /^(Passed|Not passed)/ }).count()) && states.length < 200) { states.push(await locked()); await phone.waitForTimeout(100); }
  check("the marks can't change while the result is asked for", states.length > 5 && states.every(Boolean));
  await phone.unroute("**/api/sync");

  // The question about missing marks stands there while the connection goes.
  await idle(phone);
  await press(phone, /^Start the/);
  await phone.locator("#explain-0").fill("Unmarked");
  await press(phone, "Submit");
  await marking(phone);
  await idle(phone);
  phone.removeAllListeners("dialog");
  let down = false;
  await phone.route("**/api/sync", (r) => (down ? r.abort() : r.continue()));
  phone.on("dialog", (d) => { down = true; d.accept(); });
  await press(phone, "See my result");
  check("a connection that goes during the question stops the result", await says(phone, "To see your result, this page needs a connection.") && await phone.getByRole("button", { name: "See my result" }).count() === 1);
  down = false;
  phone.removeAllListeners("dialog");
  phone.on("dialog", (d) => d.accept());
  await phone.getByText("this page needs a connection").waitFor({ state: "detached", timeout: 30000 });
  await press(phone, "See my result");
  await result(phone);
  await idle(phone);

  // Signed out in another tab
  const tab = await phone.context().newPage();
  tab.on("dialog", (d) => d.accept());
  await tab.goto(`${site}/account`);
  await tab.getByRole("button", { name: "Sign out" }).click();
  await phone.getByRole("button", { name: "Start the evaluation" }).waitFor();
  check("signing out in another tab doesn't bring up another result", await phone.getByText(/in two places|another device/).count() === 0);
  await phone.close();
}

/** A guest has one browser, and needs no connection. */
async function guestEvaluation({ page, open, press: pressIn, shot }) {
  const press = (button) => page.getByRole("button", { name: button }).click();
  const says = (text) => page.getByText(text).first().waitFor({ timeout: 60000 }).then(() => true, () => false);
  await open("evaluation", 0);
  await press(/^Start the/);
  await page.locator("#explain-0").fill("A guest");
  await pressIn("eval-a-build", "Run");
  await page.context().setOffline(true);
  await press("Submit");
  check("a guest submits without a connection", await says("Mark your explanations"));
  await press("See my result");
  check("a guest finishes without a connection", await page.getByRole("heading", { name: /^Not passed/ }).waitFor({ timeout: 20000 }).then(() => true, () => false));
  await page.context().setOffline(false);

  // Python can't be loaded when time runs out. Today is open in another tab meanwhile.
  await page.context().route("**/py-worker.mjs", (r) => r.abort());
  await page.reload();
  await press(/^Start the/);
  await press("Submit");
  await says("Submit again.");
  const second = await page.context().newPage();
  second.on("dialog", (d) => d.accept());
  await page.context().unroute("**/py-worker.mjs");
  await second.goto(`${site}/lessons/0/evaluation`);
  await second.getByRole("button", { name: "Submit" }).click();
  await second.getByRole("button", { name: "See my result" }).click({ timeout: 60000 });
  await second.getByRole("heading", { name: /^Not passed/ }).waitFor();
  await second.close();
  await press(/^Start the/);
  await page.locator("#explain-0").waitFor();
  check("a new evaluation starts without the old message", await page.getByText("Submit again.").count() === 0);
  await press("Submit");
  await says("Mark your explanations");
  await press("See my result");
  await page.context().route("**/py-worker.mjs", (r) => r.abort());
  await page.getByRole("heading", { name: /^Not passed/ }).waitFor();
  await page.reload();
  await press(/^Start the/);
  await page.locator("#explain-0").fill("Out of time");
  const today = await page.context().newPage();
  await today.goto(`${site}/today`);
  await today.locator("#exam").getByText("Its clock is running.").waitFor();
  // Once everything is saved, no other tab makes this one draw itself again.
  await today.waitForFunction(() => { const s = JSON.parse(localStorage.getItem("course-progress-v2")); return !s.unsentDrafts.length && !s.unsent.length && !s.unsentAttempts.length; });
  await today.waitForTimeout(1500);
  await today.clock.install();
  await today.clock.fastForward("01:01:00");
  check("Today notices by itself that time has run out", await today.locator("#exam").getByText("Its time has run out.").waitFor({ timeout: 10000 }).then(() => true, () => false));
  await today.goto(`${site}/lessons/1/evaluation`);
  await today.clock.fastForward("01:01:00");
  await today.reload();
  check("the page of the other lesson says that the time is over", await today.getByText(/evaluation is over\. Open it to submit/).waitFor({ timeout: 10000 }).then(() => true, () => false));
  await today.close();
  await page.clock.install();
  await page.clock.fastForward("01:01:00");
  check("without Python the page keeps trying when time is over", await says("This page keeps trying to submit them.") && await says("Time is over. Waiting to submit"));
  await shot("evaluation-no-python");
  check("nothing can be changed when time is over", await page.evaluate(() => !!document.querySelector("#explain-0").closest("[inert]")));
  await page.context().unroute("**/py-worker.mjs");
  await page.clock.fastForward("00:06");
  check("it is submitted once Python loads", await says("Mark your explanations") && await page.locator("blockquote").first().innerText() === "Out of time");
}

/** An evaluation from before each had its own place, beside a newer one, and long over. */
async function oldEvaluation({ page, open, saved }) {
  const start = Date.now() - 26 * 3600_000, text = (lesson, startedAt, said) => JSON.stringify({ lesson, version: "A", startedAt, quiz: {}, explain: { 0: said } });
  await page.goto(`${site}/py-worker.mjs`);
  const fresh = Date.now() - 60_000;
  await page.evaluate((drafts) => localStorage.setItem("course-progress-v2", JSON.stringify({ events: [], drafts: Object.fromEntries(Object.entries(drafts).map(([k, text]) => [k, { text, at: Date.now() }])), unsentDrafts: Object.keys(drafts) })),
    { $exam: text(1, start, "From the old site"), "exam:1:eval-a-build": "old = 1", [`$exam:0:${fresh}`]: text(0, fresh, ""), [`exam:0:${fresh}/explain/0`]: "Newer", [`exam:0:${fresh}:0:eval-a-build`]: "new = 1" });
  await page.goto(`${site}/today`);
  check("Today says when the time is over", await seen(page.locator("#exam").getByText("Its time has run out.")));
  await open("evaluation", 1);
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  check("an old evaluation is submitted with its answers", await page.locator("blockquote").first().innerText() === "From the old site");
  await page.getByRole("button", { name: "See my result" }).click();
  await page.getByRole("heading", { name: /Not passed yet/ }).waitFor();
  const left = (await saved()).drafts;
  check("finishing it leaves the newer evaluation alone", left[`exam:0:${fresh}/explain/0`].text === "Newer" && left[`exam:0:${fresh}:0:eval-a-build`].text === "new = 1" && left["exam:1:eval-a-build"].text === "old = 1" && await page.getByRole("button", { name: "See my result" }).count() === 0);
  await page.reload();
  check("the panel says that the other clock is running", await seen(page.getByText(/evaluation is still open, and its clock is running/)));
}

async function wholeLesson({ page, open, type, press, shot }, lesson) {
  // 11. All of a lesson, from the first page to the next day's reviews, then again from the database alone
  const name = lessonName(lesson), first = lesson === lessons[0], next = lessons.find((n) => place(n) > place(lesson) && !(n === 0 && lesson > 100)), skills = lessonFile("reviews", lesson).length;
  const parts = lessonFile("lesson", lesson).parts;
  const answer = async (step) => {
    const box = page.locator(`[id="${step.id}"]`);
    if (step.kind === "code") {
      await type(step.id, file(step.id, "solution", lesson));
      await press(step.id, "Check");
      return seen(box.getByText("Passed without help"));
    }
    if (step.kind === "explain") {
      await box.locator("textarea").fill("I would explain it in my own words, with an example from my own work.");
      await box.getByRole("button", { name: "Compare with a strong answer" }).click();
      for (const tick of await box.locator(".why input").all()) await tick.check();
      await box.getByRole("button", { name: "Save my marks" }).click();
      return seen(box.getByText("points, marked by you"));
    }
    await box.locator(option(step.answer)).click();
    await box.getByRole("button", { name: /Lock in|Check my answer/ }).click();
    return seen(box.getByText("Correct."));
  };
  await page.clock.setSystemTime(new Date("2027-03-01T09:00:00"));
  // Someone new is sent to the first lesson. The first page of the others is one click away from their overview.
  await page.goto(first ? `${site}/today` : `${site}/lessons/${lesson}`);
  await (first ? page.locator("#work").getByRole("link") : page.locator("#main").getByRole("link", { name: /Start/ })).first().click();
  let steps = 0, tasks = 0;
  const failed = [];
  for (const part of parts) {
    await page.waitForURL(`**/lessons/${lesson}/${part}`);
    for (const step of work(lessonFile(part, lesson).steps)) {
      steps++;
      if (step.kind === "code") tasks++;
      if (!(await answer(step))) failed.push(step.id);
    }
    await page.locator(".next a").click();
  }
  check(`${name}: all ${steps} steps can be completed`, !failed.length, failed.join(", "));

  await page.waitForURL("**/evaluation");
  await page.getByRole("button", { name: "Start the evaluation" }).click();
  const exam = lessonFile("evaluation", lesson).versions[0];
  for (const c of [exam.build, exam.debug]) await type(c.id, file(c.id, "solution", lesson));
  await page.getByRole("button", { name: "Show the possible causes" }).click();
  const sets = page.locator("fieldset");
  for (const [i, q] of [exam.cause, ...exam.quiz].entries()) await sets.nth(i).locator(option(q.answer)).click();
  for (const t of await page.locator("textarea").all()) await t.fill("My code sends the question, the model asks, and my code runs it.");
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByText("Mark your explanations").waitFor({ timeout: 60000 });
  for (const b of await page.locator(".why input").all()) await b.check();
  await page.getByRole("button", { name: "See my result" }).click();
  check(`${name}: the evaluation is passed`, await seen(page.getByText("Passed: 100%")));
  check(`${name}: the page title names the lesson`, (await page.title()).includes(name), await page.title());
  if (next !== undefined) {
    const onward = page.locator("#main").getByRole("link", { name: `Go on to ${next ? lessonName(next) : "the short tour"}` });
    check(`${name}: the result leads on to the next lesson`, await onward.getAttribute("href") === `/lessons/${next}`);
    await page.goto(`${site}/lessons/${lesson}`);
    check(`${name}: the overview leads on to the next lesson`, await seen(onward));
  }
  await page.goto(`${site}/progress`);
  await page.locator(".state").first().waitFor();
  check(`${name}: all ${skills} skills are Demonstrated`, await page.locator(".state.demonstrated").count() === skills);

  await page.clock.setSystemTime(new Date("2027-03-02T09:00:00"));
  await page.goto(`${site}/today`);
  check(`${name}: the first reviews are due the next day`, await seen(page.getByText("Review first")));
  await shot(`whole-lesson-${lesson}-day-2`);
  await page.waitForFunction(() => {
    const s = JSON.parse(localStorage.getItem("course-progress-v2"));
    return !s.unsent.length && !s.unsentDrafts.length && !s.unsentAttempts.length;
  });
  const before = await (await page.request.get(`${site}/api/export`)).json();
  const runs = before.attempts.filter((a) => a.kind === "check");
  check(`${name}: the database holds every result, without signing in`, before.results.length === steps + 1 && runs.length === tasks + 2 && runs.every((a) => a.result.passed && a.code.length > 50),
    `${before.results.length} results for ${steps + 1}, ${runs.length} checks for ${tasks + 2}`);
  check(`${name}: the database holds the evaluation answers`, before.attempts.some((a) => a.kind === "evaluation" && Object.keys(a.result.answers.explain).length === 2));

  await page.goto(`${site}/py-worker.mjs`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${site}/progress`);
  check(`${name}: everything comes back when the browser's copy is erased`, await seen(page.locator(".state.demonstrated").nth(skills - 1)));
  await open(parts[0], lesson);
  await page.locator("#s1-build").getByText("Earlier attempts").click();
  check(`${name}: earlier attempts can be opened`, await seen(page.locator("#s1-build .attempts").getByText(/\d+ of \d+ tests passed/)));
  if (lesson === 1) await shot("attempts");
}

/** Every page of a lesson on a small phone and in both themes: it fits, it can be read, and its things to try are there. */
async function pagesOf({ page, open, shot }, lesson) {
  const parts = ["", ...lessonFile("lesson", lesson).parts, ...lessonFile("extra", lesson).map((x) => `extra-${x.skill}`), "evaluation"], wrong = [];
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const part of parts) {
    const steps = part && !/^extra-|^evaluation$/.test(part) ? lessonFile(part, lesson).steps : [], tries = steps.filter((s) => s.kind === "try").length;
    await page.goto(site);
    await page.evaluate(() => localStorage.setItem("theme", "light"));
    await open(part, lesson);
    await page.waitForFunction((n) => document.querySelectorAll(".demo").length === n && [...document.querySelectorAll(".demo")].every((d) => d.innerText.trim().length > 20), tries, { timeout: 8000 }).catch(() => wrong.push(`${part}: not all ${tries} things to try are there`));
    if (steps.some((s) => s.kind === "code")) await page.locator(".cm-content").first().waitFor();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) wrong.push(`${part}: ${wide}px too wide`);
    const raw = await page.evaluate(() => { const copy = document.querySelector("#main").cloneNode(true); copy.querySelectorAll("pre, code, .editor").forEach((e) => e.remove()); return /\*\*\w|\]\(http|\bundefined\b|\[object Object\]/.exec(copy.textContent)?.[0]; });
    if (raw) wrong.push(`${part}: shows ${raw}`);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      const pale = await paleText(page);
      if (pale) wrong.push(`${part}, ${theme}: ${pale}`);
    }
  }
  check(`${lessonName(lesson)}: all ${parts.length} pages fit a small phone and can be read in both themes`, !wrong.length, wrong.join("\n     "));
}

/** The questions of a review come in a file of their own, which can fail to arrive. */
async function reviewQuestionsLost({ page }) {
  await page.clock.setSystemTime(new Date("2027-03-02T09:00:00"));
  await seed(page, work(lessonFile("1-cannot-know").steps).map((s) => ({ id: `lost-${s.id}`, at: 1, day: "2027-03-01", type: s.kind === "code" ? "check" : "answer", key: `1:${s.id}`, ok: true })));
  await page.context().route("**/reviews/*.json", (r) => r.abort());
  await page.goto(`${site}/review`);
  check("a review whose questions don't arrive says so", await seen(page.getByText("The question can’t be loaded.")));
  await page.context().unroute("**/reviews/*.json");
  await page.getByRole("button", { name: "Try again" }).click();
  check("trying again brings the question", await seen(page.locator(".option").first()));
}

async function demos({ page, open, shot }) {
  // The things to try in the foundation lesson
  const demo = page.locator(".demo"), press = (name) => demo.getByRole("button", { name, exact: true }).click();
  const slide = async (value) => demo.getByRole("slider").fill(String(value));
  const says = (text) => seen(demo.getByText(text).first());
  await open("1-learning", 0);
  await press("Take one training step");
  check("demo: a training step makes the miss smaller", await says(/after 1 training step/) && await seen(demo.getByText("2.17", { exact: true })));
  await demo.getByRole("radio", { name: /Big steps/ }).check();
  await press("Start again");
  for (let i = 0; i < 6; i++) await press("Take one training step");
  check("demo: big steps make it worse", Number((await demo.locator("p[aria-live] b").innerText()).split(" ")[0]) > 8);
  check("demo: the page says when the line leaves the chart", await says(/below the chart/));
  await shot("demo-learning");
  await open("2-tokens", 0);
  await demo.getByRole("textbox").fill("strawberry");
  check("demo: strawberry is two tokens", await says("2") && await demo.locator(".tokens span").count() === 2);
  await shot("demo-tokens");
  await open("3-next-word", 0);
  for (const word of ["dog", "ate", "the", "fish"]) await press(word);
  check("demo: words are added", await says(/the dog ate the fish/));
  await shot("demo-next-word");
  while (await demo.locator(".bars button:enabled").count()) await demo.locator(".bars button:enabled").first().click();
  check("demo: it says why it stops at 40 words", await says(/That is enough: 40 words/));
  await open("4-choosing", 0);
  await slide(0.1);
  await press("Ask 20 times");
  check("demo: at 0.1 every answer is the same", await says(/good 20, salty 0, strange 0/));
  await shot("demo-temperature");
  await open("5-meaning", 0);
  check("demo: bank is about water", await says("Here it means the side of a river."));
  await demo.getByRole("radio").nth(1).check();
  check("demo: bank is about money", await says("Here it means a place for money."));
  await shot("demo-attention");
  await open("6-assistant", 0);
  await slide(30);
  check("demo: the instructions fall out", await says(/must answer in French/));
  await demo.getByRole("checkbox").check();
  check("demo: the instructions are kept", !(await demo.locator("p[aria-live]").innerText()).includes("French"));
  await shot("demo-window");
  const deeper = page.locator("details.deeper");
  check("the deeper part is closed at first and opens", await deeper.evaluate((e) => !e.open) && await deeper.locator("summary").click().then(() => deeper.evaluate((e) => e.open)));

  // The things to try in F1
  await open("1-rules", 101);
  check("demo: a rule answers", await says("A month costs 35 euros.") && await says("Rule 2 answered."));
  await press("Is it expensive?");
  check("demo: no rule fits other words for the same thing", await says(/No rule fits/) && await demo.locator("tr.fires").count() === 0);
  await press("I don't want to cancel, just to pause");
  check("demo: the word cancel is enough", await says("Rule 3 answered."));
  await shot("demo-rules");
  await open("2-examples", 101);
  check("demo: the expert's line makes 4 mistakes", await says("4 mistakes: 4 ripe called unripe, and 0 unripe called ripe."));
  await press("Let the program try all the lines");
  check("demo: the program finds a line with 1 mistake", await says("The program tried all the lines and chose this one. 1 mistake: 1 ripe called unripe, and 0 unripe called ripe.") && await demo.getByRole("slider").inputValue() === "5.5" && await demo.locator("svg .wrong").count() === 1);
  await shot("demo-line");
  await open("3-layers", 101);
  await press("Left column");
  check("demo: a column is vertical", await says("That means vertical.") && await demo.locator("tr.fires").count() === 1);
  await demo.getByRole("button", { name: "Row 2, column 1" }).click();
  check("demo: with a gap nothing fires", await says("Nothing was found.") && await demo.locator("tr.fires").count() === 0);
  await press("Cross");
  check("demo: a cross can't be decided", await says(/so it can't decide/));
  await shot("demo-cells");
  await open("4-new-things", 101);
  const drawn = async (n) => { await demo.getByRole("radio").nth(n).check(); await press("Draw eight pictures"); return (await demo.locator("p[aria-live]").innerText()).match(/\d+/g).map(Number); };
  check("demo: with everything in view, only copies", (await drawn(2)).join() === "0,8,0");
  const [fresh, copies, broken] = await drawn(1);
  check("demo: with the row above, nothing is broken", fresh + copies === 8 && broken === 0);
  await shot("demo-pictures");
  let odd = 0;
  for (let i = 0; i < 5; i++) odd += (await drawn(0))[2];
  check("demo: without a look above, rows don't fit", odd > 0);
  await open("5-agents", 101);
  await demo.getByRole("radio", { name: "19:00 is full" }).check();
  while (await demo.getByRole("button", { name: "Next step" }).isEnabled()) await press("Next step");
  check("demo: the workflow fails and the agent finds another time", await says("No table, and the guest was told that there is one.") && await says("The table is booked."));
  await shot("demo-steps");
  await demo.getByRole("radio", { name: "Everything is full" }).check();
  for (let i = 0; i < 3; i++) await press("Next step");
  check("demo: the agent says that everything is full", await says("No table, and the guest knows it."));
  await open("6-choosing", 101);
  check("demo: the language model is cheapest at first", await says("€70.00") && await demo.locator("p[aria-live] b").innerText() === "language model");
  await demo.getByRole("slider", { name: /Cost of one mistake/ }).fill("1");
  check("demo: with cheap mistakes the rules win", await demo.locator("p[aria-live] b").innerText() === "rules");
  await shot("demo-ways");

  // The menu shows where you are, also after a reload on a small screen
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [lesson, part] of [[1, "evaluation"], [1, "projects"], [0, "evaluation"]]) {
    await open(part, lesson);
    await page.locator('.lesson-nav a[aria-current] >> text=/./').first().waitFor();
    await page.waitForTimeout(700);
    const box = await page.locator(".lesson-nav a[aria-current]").boundingBox();
    check(`the menu shows ${part} of lesson ${lesson} at 390 pixels`, box.x >= 0 && box.x + box.width <= 390, JSON.stringify(box));
  }
}

// 12. Learners who get stuck, in every way the plan describes
const stuckLearner = (page) => {
  const goTo = async (day, path) => { await page.clock.setSystemTime(new Date(`${day}T09:00:00`)); await page.goto(site + path); };
  const pick = async (id, choice) => {
    const box = page.locator(`[id="${id}"]`);
    await box.locator(option(choice)).click();
    await box.getByRole("button", { name: "Check my answer" }).click();
  };
  const tools = lessonFile("2-describe").steps, extra = lessonFile("extra");
  const only = (...ids) => finishedSections("2027-03-01", "2-describe").filter((e) => !ids.some((id) => e.key === `1:${id}`));
  const advice = page.locator("section.panel").filter({ hasText: "Before you move on" });
  return { goTo, pick, tools, extra, only, advice };
};

async function wrongAnswerThenCode({ page, open, type, press, shot }) {
  const { goTo, pick, tools, extra, only, advice } = stuckLearner(page);

  // A wrong answer
  await seed(page, only("2-describe-4", "s2-build"));
  await goTo("2027-03-01", "/lessons/1/2-describe");
  await pick("2-describe-4", (tools.find((s) => s.id === "2-describe-4").answer + 1) % 3);
  check("a wrong answer leads to another explanation", await seen(advice.getByText("explained another way")));
  await shot("advice-section");
  await advice.getByRole("link", { name: "Show me" }).click();
  await page.waitForURL("**/extra-tools");
  for (const q of extra[1].again.filter((s) => s.kind === "quiz")) await pick(q.id, q.answer);
  await page.waitForTimeout(500);
  await shot("extra");

  // Code that keeps failing
  await open("2-describe");
  check("two right answers settle it", await seen(page.locator("#s2-build .cm-content")) && await advice.count() === 0);
  for (let i = 0; i < 2; i++) await press("s2-build", "Check");
  await page.locator("#s2-build").getByRole("button", { name: "Start from the partly written version" }).click();
  check("a partly written version opens", await seen(page.locator("#s2-build .cm-content").getByText("___").first()));
  await page.locator("#s2-build").scrollIntoViewIfNeeded();
  await shot("guided");
  await type("s2-build", file("s2-build", "solution"));
  await press("s2-build", "Check");
  check("it counts as help", await seen(page.locator("#s2-build").getByText("Passed with help")));
  await goTo("2027-03-02", "/today");
  check("Today suggests doing it again alone", await seen(page.locator("#advice").getByText("again, without help")));
  await shot("today-advice");
  await page.locator("#advice").getByRole("link", { name: "Do it alone" }).click();
  await page.locator("#s2-build").getByRole("button", { name: "Do it again without help" }).click();
  check("it starts from the original code, with the answers hidden", await seen(page.locator("#s2-build .cm-content").getByText("...", { exact: true }).first())
    && await page.locator("#s2-build").getByText(/Compare with our solution|Earlier attempts/).count() === 0);
  await type("s2-build", file("s2-build", "solution"));
  await press("s2-build", "Check");
  check("the second time counts as done alone", await seen(page.locator("#s2-build").getByText("Passed without help")));

}

async function weakExplanationThenTwoMisses({ page, type, press }) {
  const { goTo, pick, extra, only, advice } = stuckLearner(page);
  // Code that passes, with a weak explanation
  await seed(page, only("2-describe-7"));
  await goTo("2027-03-01", "/lessons/1/2-describe");
  const box = page.locator('[id="2-describe-7"]');
  await box.locator("textarea").fill("Because it is safer when my code does it, I think.");
  await box.getByRole("button", { name: "Compare" }).click();
  await box.getByRole("button", { name: "Save my marks" }).click();
  await advice.getByRole("link", { name: "Try it" }).click();
  await page.waitForURL("**/extra-tools#read-tools-1");
  for (const q of extra[1].understand.filter((s) => s.kind === "quiz")) await pick(q.id, q.answer);
  await type("x-tools", file("x-tools", "solution"));
  await press("x-tools", "Check");
  check("a weak explanation leads to reading and changing code", await seen(page.locator("#x-tools").getByText("Passed without help")));

  // The same skill missed twice
  await seed(page, [...finishedSections("2027-03-01", "1-cannot-know"), ...only(), ...["tools-1", "tools-2"].flatMap((item) => ["02", "03"].map((d) =>
    ({ id: `m-${item}-${d}`, at: Date.parse(`2027-03-${d}`), day: `2027-03-${d}`, type: "review", skill: "1:tools", item: d === "02" ? item : item.replace("1", "3").replace("2", "4"), ok: false })))].sort((a, b) => a.at - b.at));
  await goTo("2027-03-03", "/today");
  check("a second miss leads back to an earlier skill", await seen(page.locator("#advice").getByText("Go back to “Knowing what a model can't know”")), await page.locator("#main").innerText());

}

async function stuckProjectThenSetup({ page, open, type, press, shot, saved }) {
  const { goTo } = stuckLearner(page);
  // A project that is not finished
  await goTo("2027-03-03", "/lessons/1/projects");
  await press("project-b", "Check");
  await page.locator("#project-b").getByText("Not getting anywhere?").click();
  await page.locator("#project-b").getByRole("button", { name: /I don’t know where to begin/ }).click();
  const step = page.locator("#project-b .milestones [aria-current]");
  check("a stuck project turns into small steps", await seen(step.getByText("Say hello")));
  await type("project-b", 'def answer(model, question, patient_id):\n    r = model.create(messages=[{"role": "user", "content": question}])\n    return {"text": r["content"][0]["text"], "trace": []}\n');
  await press("project-b", "Check");
  check("finishing a step moves to the next", await seen(step.getByText("One lookup that works")));
  await shot("project-steps");
  await page.reload();
  check("the step is remembered", await seen(step.getByText("One lookup that works")));
  await page.locator("#project-b").getByText("Not getting anywhere?").click();
  await page.locator("#project-b").getByRole("link", { name: /build something else/ }).click();
  await goTo("2027-03-03", "/today");
  check("swapping offers the other project", await seen(page.locator("#advice").getByText("Build “Parcel tracker” instead")), await page.locator("#main").innerText());

  // A link to a task far down a page
  await page.goto("about:blank");
  await goTo("2027-03-03", "/lessons/1/projects#project-c");
  await page.waitForTimeout(1500);
  const top = await page.locator("#project-c").evaluate((e) => Math.round(e.getBoundingClientRect().top));
  check("a link to a task lands on it", top >= -5 && top < 300, `${top}px`);

  // Python does not start
  await page.context().route("**/python/**", (r) => r.abort());
  const before = (await saved()).events.length;
  await open("1-cannot-know");
  await page.locator("#s1-build .actions").getByRole("button", { name: "Check" }).click();
  check("a setup problem is not blamed on the learner", await seen(page.locator("#s1-build").getByText("doesn’t count against you")) && (await saved()).events.length === before);
  await page.locator("#s1-build").getByRole("link", { name: "check your setup" }).click();
  check("the setup page finds the cause", await seen(page.locator(".tests .bad").getByText("Python runs in this browser")));
  await shot("setup");
}

// 13. The design: what guides the eye has to be there, in place and true
async function design({ page, shot, open, type, press }) {
  const site404 = `${site}/lessons/999`, menu = page.locator(".steps-here"), theme = page.getByRole("button", { name: "Change between light and dark" });
  const section = lessonFile("1-rules", 101), counted = work(section.steps);
  // A finished section beside an untouched one
  await seed(page, counted.map((s) => ({ id: `d-${s.id}`, at: 1, day: "2027-03-01", type: s.kind === "code" ? "check" : "answer", key: `101:${s.id}`, ok: true })));
  await open("1-rules", 101);
  await seen(page.locator(".lesson-nav li.done"));
  check("each finished step has its tick in the menu", await menu.locator("svg").count() === counted.length, `${await menu.locator("svg").count()} of ${counted.length}`);
  check("a finished section has a full stop", await page.locator(".lesson-nav .done .stop svg").count() === 1 && await page.locator(".lesson-nav .done .stop").evaluate((e) => getComputedStyle(e).backgroundColor === getComputedStyle(e).borderTopColor));
  check("the menu and the page show the section's number", (await page.locator(".lesson-nav a[aria-current]").innerText()).startsWith("1. ") && (await page.locator(".which").innerText()).includes("Section 1"));
  await page.goto(`${site}/progress`);
  await page.locator(".progress .meter").first().waitFor({ state: "attached" });
  const wrong = await page.locator(".progress td:has(.meter)").evaluateAll((l) => l.filter((td) => { const [a, of] = td.innerText.match(/\d+/g).map(Number), m = td.querySelector(".meter"); return Math.abs(m.firstChild.getBoundingClientRect().width / m.getBoundingClientRect().width - a / of) > 0.02; }).length);
  check("the bars on Progress are as long as their numbers say", wrong === 0 && (await page.locator(".progress .meter i").evaluateAll((l) => l.some((i) => i.offsetWidth > 5))), `${wrong} wrong`);
  await open("", 101);
  check("the overview shows the numbers of the sections", await seen(page.locator(".parts").getByText("Section 4", { exact: true })));
  check("the overview shows how far the learner is", await page.locator(".panel .meter i").evaluate((i) => i.offsetWidth / i.parentElement.offsetWidth).then((x) => x > 0.05 && x < 0.3));
  for (const width of [390, 768, 1000]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${site}/progress`);
    const cell = page.locator(".progress td").first();
    await cell.waitFor();
    check(`on Progress each number has its name, at ${width} pixels`, (await page.locator(".progress tr").nth(1).locator("td").evaluateAll((l) => l.map((e) => getComputedStyle(e, "::before").content))).every((c) => c.length > 4) && await page.locator(".board").first().evaluate((e) => e.scrollWidth <= e.clientWidth));
  }

  // Every entry in the menu marks its own step
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const part of ["1-rules", "2-examples", "debug", "projects"]) {
    await open(part, 101);
    await page.waitForTimeout(500);
    const all = work(lessonFile(part, 101).steps).length, links = await menu.locator("a").all();
    const off = [];
    for (const link of links) {
      await link.click();
      await page.waitForTimeout(120);
      if (await link.getAttribute("data-here") === null || await menu.locator("[data-here]").count() !== 1) off.push(await link.innerText());
    }
    check(`the menu marks the chosen step: ${part}`, links.length >= all && !off.length, `${links.length} entries for ${all} steps; ${off.join("; ")}`);
  }

  // The bench stays beside a long task, and shows first what failed
  await open("projects", 101);
  await type("project-b", file("project-b", "solution", 101).replace("< margin - 1e-9", "<= margin"));
  await page.locator("#project-b .brief").evaluate((e) => scrollBy(0, e.getBoundingClientRect().top + 250));
  await page.waitForTimeout(300);
  const gap = await page.locator("#project-b .bench").evaluate((e) => e.getBoundingClientRect().top - document.querySelector(".top").getBoundingClientRect().bottom);
  check("the editor stays in view beside a long task", gap >= 0 && gap < 40, `${gap}px`);
  for (const height of [900, 650]) {
    await page.setViewportSize({ width: 1366, height });
    await press("project-b", "Check");
    await page.waitForTimeout(300);
    const box = await page.locator("#project-b .tests li").first().evaluate((e) => { const r = e.getBoundingClientRect(), b = e.closest(".bench").getBoundingClientRect(); return [r.top - b.top, b.bottom - r.top, innerHeight - r.top, e.className]; });
    check(`the first failed test is in sight after Check, at a height of ${height}`, box[0] >= 0 && box[1] > 40 && box[2] > 40 && box[3] === "bad", box.join());
  }
  check("the tests that passed can be opened", await seen(page.locator("#project-b").getByText(/Show the \d+ tests that passed/)));
  await shot("design-failed");

  // The theme: before the first paint, on a wrong address, and in the browser's own bar
  await page.setViewportSize({ width: 1440, height: 900 });
  await theme.click();
  const bars = () => page.locator("meta[name=theme-color]").evaluateAll((l) => [...new Set(l.map((m) => m.content))].join());
  check("the browser's bar follows the theme button", await bars() === "#0f1116", await bars());
  await page.addInitScript(() => { const look = () => document.querySelector("main") ? window.first ??= getComputedStyle(document.body).backgroundColor : requestAnimationFrame(look); look(); });
  for (const address of [`${site}/today`, site404, `${site}/nope/xyz`]) {
    await page.goto(address);
    await page.waitForFunction(() => window.first);
    const [first, now] = await page.evaluate(() => [window.first, getComputedStyle(document.body).backgroundColor]);
    check(`dark from the first frame: ${address.slice(site.length)}`, first === "rgb(15, 17, 22)" && now === first && await bars() === "#0f1116", `${first} ${now} ${await bars()}`);
  }
  check("a wrong address leads back to Today", await seen(page.locator("#main").getByRole("link", { name: "Go to Today" })));
  await shot("design-not-found");
  await theme.click();

  // The evaluation: one column, and a clock that covers nothing
  const edges = () => page.evaluate(() => { const h = document.querySelector("#main h1").getBoundingClientRect(); return [...document.querySelectorAll("#main > .actions, #main > h2, #main > .exam > .step, #main > div > .step")].filter((e) => e.offsetHeight && !e.nextElementSibling?.matches(".code-step")).filter((e) => Math.abs(e.getBoundingClientRect().left - h.left) > 1).map((e) => e.textContent.slice(0, 30)); });
  await open("evaluation", 101);
  const start = page.getByRole("button", { name: "Start the evaluation" });
  await start.waitFor();
  const before = await edges();
  await start.click();
  await page.locator("#explain-0").waitFor();
  const during = await edges();
  const hidden = await page.evaluate(async () => {
    const found = [];
    for (const e of document.querySelectorAll("#main h2, #main h3")) { e.scrollIntoView(); await new Promise(requestAnimationFrame); if (e.getBoundingClientRect().top < document.querySelector(".clock").getBoundingClientRect().bottom) found.push(e.textContent); }
    return found;
  });
  const text = await page.locator(".clock").evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left - document.querySelector("#main h1").getBoundingClientRect().left; });
  check("the clock stands above the text", Math.abs(text) < 1, `${text}px`);
  check("the clock covers no heading", !hidden.length, hidden.join("; "));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.locator("#explain-0").focus();
  const covered = [];
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Shift+Tab");
    const r = await page.evaluate(() => { const e = document.activeElement, b = e.getBoundingClientRect(), c = document.querySelector(".clock").getBoundingClientRect(); return e.closest("#main") && b.height < 300 && b.top < c.bottom - 1 && b.bottom > c.top ? e.innerText.slice(0, 30) || e.className : ""; });
    if (r) covered.push(r);
  }
  check("the clock covers nothing that has the focus", !covered.length, covered.join("; "));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByRole("heading", { name: "Mark your explanations" }).waitFor({ timeout: 60000 });
  const marks = await edges();
  await page.getByRole("button", { name: "See my result" }).click();
  await page.getByRole("heading", { name: /^Not passed/ }).waitFor();
  const all = [...before, ...during, ...marks, ...await edges()];
  check("text, boxes and buttons of the evaluation share one edge", !all.length, all.join("; "));
  check("the menu of a lesson reaches the bottom of the window", await page.locator(".lesson").evaluate((e) => e.getBoundingClientRect().bottom + scrollY >= innerHeight - 1));

  // High contrast
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(`${site}/today`);
  await page.locator(".lengths label").first().waitFor();
  check("the chosen time can be seen in high contrast", new Set(await page.locator(".lengths label").evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundColor))).size === 2);
  await page.emulateMedia({ forcedColors: null });

  // The top bar on phones: signed out, signed in, and without a connection
  const cut = () => page.locator(".top nav a").evaluateAll((l) => l.filter((a) => a.scrollWidth > a.clientWidth + 1 || a.getBoundingClientRect().right > innerWidth).map((a) => a.innerText));
  const short = async (who) => { for (const width of [320, 360, 390]) { await page.setViewportSize({ width, height: 700 }); const found = await cut(); check(`the top bar fits at ${width} pixels, ${who}`, !found.length, found.join("; ")); } };
  await short("signed out");
  await page.goto(`${site}/account`);
  const form = page.locator("form").filter({ has: page.getByRole("heading", { name: "Create an account" }) });
  await form.getByLabel("Name").fill(`maria${Date.now() % 1e6}`);
  await form.getByLabel("Password").fill("a long password");
  await form.getByRole("button").click();
  await page.getByText("Everything is saved to your account.").waitFor({ timeout: 15000 });
  await page.goto(`${site}/lessons/101/2-examples`);
  await page.locator(".option").first().waitFor();
  await page.context().setOffline(true);
  await page.locator(".option").first().click();
  await page.getByRole("button", { name: "Lock in my prediction" }).click();
  check("a phone says that work isn't saved", await seen(page.locator(".top").getByText("Not saved", { exact: true })));
  await short("not saved");
  await shot("design-not-saved");
  await page.context().setOffline(false);
}

// The journeys do not depend on each other, so several run at the same time.
const journeys = [exercises, sectionOne, projectsAndEvaluation, layout, reviews, oldProgress, accounts, twoEvaluations, evaluationsOnTwoDevices, submittedTwice, connectionLost, guestEvaluation, oldEvaluation, partlyWritten, demos, wrongAnswerThenCode, weakExplanationThenTwoMisses, stuckProjectThenSetup, design, faults, reviewQuestionsLost]
  .map((run) => ({ name: run.name, run }));
const queue = [...toWork.map((n) => ({ name: "lessons", run: (tools) => wholeLesson(tools, n) })), ...journeys, ...toWork.map((n) => ({ name: "pages", run: (tools) => pagesOf(tools, n) }))].filter((j) => !process.env.JOURNEYS || process.env.JOURNEYS.split(",").includes(j.name));
if (!queue.length) check("there is something to check", false, "No journey or lesson has this name.");
const refused = { faults: ["status of 400", "could not be read"], design: ["status of 404"] };
await Promise.all(Array.from({ length: Number(process.env.AT_ONCE ?? 12) }, async () => {
  for (let j; (j = queue.shift());) {
    const tools = await learner(refused[j.name]);
    try { await j.run(tools); } catch (e) { check(`${j.name} finished`, false, String(e)); }
    await tools.page.context().close();
  }
}));
check("no errors in the browser console", errors.length === 0, errors.join("\n"));
await browser.close();
console.log(failures ? `${failures} checks failed` : "All browser checks passed");
process.exit(failures ? 1 : 0);
