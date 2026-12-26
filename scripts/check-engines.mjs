// Drives the built site in Firefox and in WebKit, the engine of Safari, through their own drivers. It covers the main path;
// scripts/check-browser.mjs has the full check in Chromium. Needs the site running, and geckodriver or WebKitWebDriver:
//   ENGINE=firefox DRIVER=/path/to/geckodriver npm run check:engines
//   ENGINE=webkit DRIVER=/usr/bin/WebKitWebDriver xvfb-run -a npm run check:engines
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const site = process.env.SITE ?? "http://localhost:3000", shots = process.env.SHOTS, engine = process.env.ENGINE ?? "firefox";
const port = Number(process.env.DRIVER_PORT ?? 4460), lessons = readdirSync("content/lessons").filter((f) => existsSync(`content/lessons/${f}/lesson.yaml`)).map(Number).filter((n) => !process.env.LESSONS || process.env.LESSONS.split(",").map(Number).includes(n)), home = (lesson) => `content/lessons/${String(lesson).padStart(2, "0")}`, folder = (lesson) => `${home(lesson)}/exercises`;
const file = (id, name, lesson = 1) => readFileSync(`${folder(lesson)}/${id}/${name}.py`, "utf8");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const check = (name, ok, extra = "") => { if (!ok) failures++; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${ok ? "" : extra}`); };

const driver = spawn(process.env.DRIVER ?? (engine === "firefox" ? "geckodriver" : "WebKitWebDriver"), [engine === "firefox" ? "--port" : `--port=${port}`, ...(engine === "firefox" ? [String(port)] : [])], { stdio: "ignore" });
const send = async (method, path, body) => {
  const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const { value } = await r.json();
  if (!r.ok) throw new Error(`${path}: ${value.message}`);
  return value;
};
const capabilities = { alwaysMatch: { ...(engine === "firefox" ? { "moz:firefoxOptions": { args: ["-headless"] } } : {}), timeouts: { script: 180000 }, unhandledPromptBehavior: "accept" } };
const CTRL = "\uE009", SHIFT = "\uE008", ENTER = "\uE007", HOME = "\uE011", BACK = "\uE003", TAB = "\uE004";

/** A separate learner with their own browser. */
async function learner() {
  const { sessionId, capabilities: c } = await send("POST", "/session", { capabilities });
  const at = `/session/${sessionId}`;
  const run = (script, ...args) => send("POST", `${at}/execute/async`, { script: `const done = arguments[arguments.length - 1]; (async (...a) => { ${script} })(...arguments).then(done, (e) => done({ failed: String(e) }));`, args });
  const until = async (script, ...args) => { for (let i = 0; i < 160; i++) { const v = await run(script, ...args); if (v && !v.failed) return v; await pause(250); } return false; };
  const find = async (css, text = "") => {
    const el = await until(`const all = [...document.querySelectorAll(a[0])].filter((e) => e.offsetHeight && e.textContent.includes(a[1])); return all.find((e) => e.textContent.trim() === a[1]) ?? all[0];`, css, text);
    if (!el) throw new Error(`not found: ${css} ${text}`);
    return Object.values(el)[0];
  };
  const click = async (css, text) => { const id = await find(css, text); await run(`a[0].scrollIntoView({ block: "center" });`, { "element-6066-11e4-a52e-4f735466cecf": id }); await send("POST", `${at}/element/${id}/click`, {}); };
  const keys = (list) => send("POST", `${at}/actions`, { actions: [{ type: "key", id: "k", actions: list.map(([type, value]) => ({ type, value })) }] });
  const tap = (...held) => keys([...held.map((k) => ["keyDown", k]), ...held.toReversed().map((k) => ["keyUp", k])]);
  const write = (text) => keys([...text].flatMap((k) => [["keyDown", k], ["keyUp", k]]));
  const editor = (id) => run(`return [...document.querySelectorAll("#" + a[0] + " .cm-line")].map((l) => l.textContent).join("\\n");`, id);
  return {
    name: `${c.browserName} ${c.browserVersion}`, run, until, click, tap, write, editor,
    open: (path) => send("POST", `${at}/url`, { url: site + path }),
    size: (width, height) => send("POST", `${at}/window/rect`, { width, height }),
    shot: async (n) => { if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(`${shots}/${engine}-${n}.png`, Buffer.from(await send("GET", `${at}/screenshot`), "base64")); } },
    /** Text on the page. */
    seen: (text) => until(`return document.body.innerText.includes(a[0]);`, text),
    /** Replaces the code with real key presses, as a person would. */
    type: async (id, code) => {
      await click(`#${id} .cm-content`);
      await tap(CTRL, "a"); await tap(BACK);
      for (const [i, line] of code.trimEnd().split("\n").entries()) {
        if (i) { await tap(ENTER); await write("x"); await tap(SHIFT, HOME); await tap(SHIFT, HOME); await tap(BACK); await tap(CTRL, "\uE010"); }
        await write(line);
      }
    },
    fill: async (css, text) => { const id = await find(css); await send("POST", `${at}/element/${id}/clear`, {}); await send("POST", `${at}/element/${id}/value`, { text }); },
    close: () => send("DELETE", at),
  };
}

const SAVED = `const s = JSON.parse(localStorage.getItem("course-progress-v2")); return s?.owner && !s.unsent.length && !s.unsentDrafts.length && !s.unsentAttempts.length;`;
const people = [];
try {
  for (let i = 0; i < 40 && !(await fetch(`http://127.0.0.1:${port}/status`).then(() => true, () => false)); i++) await pause(250);
  const a = await learner();
  people.push(a);
  console.log(`Testing ${a.name}`);
  await a.size(1300, 900);

  await a.open("/");
  for (const lesson of lessons) {
    const ids = readdirSync(folder(lesson));
    const outcome = {};
    for (const id of ids) for (const n of ["solution", "starter"]) {
      outcome[`${id}/${n}`] = await a.run(`
        const w = (window.checker ??= new Worker("/py-worker.mjs", { type: "module" }));
        return await new Promise((r) => { w.onmessage = ({ data }) => data.id === a[0].id && r(data.result.results.map((t) => t.ok)); w.onerror = (e) => r({ failed: e.message ?? "worker" }); w.postMessage(a[0]); });`,
      { id: `${id}/${n}`, code: file(id, n, lesson), tests: file(id, "tests", lesson) });
    }
    const passes = (k) => Array.isArray(outcome[k]) && outcome[k].length > 0 && outcome[k].every(Boolean);
    check(`lesson ${lesson}: ${ids.length} solutions pass`, ids.every((id) => passes(`${id}/solution`)), ids.filter((id) => !passes(`${id}/solution`)).join(" "));
    check(`lesson ${lesson}: ${ids.length} starters fail`, ids.every((id) => Array.isArray(outcome[`${id}/starter`]) && !passes(`${id}/starter`)));
  }

  await a.open("/lessons/1/1-cannot-know");
  await a.click(".option");
  await a.click("button", "Lock in my prediction");
  check("a prediction shows the explanation", await a.until(`return /Not quite\\.|Correct\\./.test(document.body.innerText);`));
  const code = file("s1-build", "solution").trimEnd();
  await a.type("s1-build", code);
  check("typed code arrives as typed", (await a.editor("s1-build")) === code, await a.editor("s1-build"));
  await a.click("#s1-build .actions button", "Run");
  check("run shows the output and the conversation", await a.seen("Good news!") && await a.until(`return !!document.querySelector("#s1-build .lanes .got");`));
  await a.click("#s1-build .actions button", "Check");
  check("the solution passes", await a.seen("Passed without help"));
  await a.shot("section");
  await a.type("s1-check", "while True:\n    pass");
  await a.click("#s1-check .actions button", "Run");
  check("an endless loop is stopped", await a.seen("Stopped after 10 seconds"));
  await a.click("#s1-check .cm-content");
  await a.tap("\uE00C"); await a.tap(TAB);
  check("Escape and Tab leave the editor", await a.run(`return !document.activeElement.closest(".cm-editor");`));
  check("everything is saved", await a.until(SAVED));
  await a.open("/lessons/1/1-cannot-know");
  check("progress and code survive a reload", await a.seen("Passed without help") && await a.until(`return document.querySelector("#s1-check .cm-content")?.textContent.includes("while True");`));

  const name = `engine-${Date.now().toString(36)}`, password = "a long password";
  const form = async (p, title) => {
    await p.open("/account");
    await p.until(`const f = [...document.querySelectorAll("form")].find((f) => f.innerText.includes(a[0])); if (f) f.id = "the-form"; return !!f;`, title);
    await p.fill("#the-form input:not([type=password]):not([type=checkbox])", name);
    await p.fill("#the-form input[type=password]", password);
    await p.click("#the-form button");
  };
  await form(a, "Create an account");
  check("an account keeps the work", await a.seen("Everything is saved to your account."));
  if (engine === "firefox") {
    // geckodriver runs one browser at a time.
    await a.click("button", "Sign out");
    check("signing out clears the browser", await a.until(`return !(JSON.parse(localStorage.getItem("course-progress-v2") ?? "{}").events ?? []).length;`));
  } else { await a.close(); people.pop(); people.push(await learner()); await people[0].size(1300, 900); }
  const b = people[0];
  await form(b, "Sign in");
  await b.seen("Everything is saved to your account.");
  await b.open("/lessons/1/1-cannot-know");
  check("signing in brings the work back", await b.seen("Passed without help") && await b.until(`return document.querySelector("#s1-check .cm-content")?.textContent.includes("while True");`));

  await b.open("/lessons/1/evaluation");
  await b.click("button", "Start the evaluation");
  check("the evaluation starts its clock", await b.until(`return /59:\\d\\d left|60:00 left/.test(document.body.innerText);`));
  await b.click("button", "Submit");
  await b.click("button", "See my result");
  check("an empty evaluation is marked", await b.seen("Not passed yet"));

  await b.open("/lessons/0/1-learning");
  await b.click("button", "Take one training step");
  check("a thing to try answers to a button", await b.seen("after 1 training step"));

  await b.open("/lessons/101/3-layers");
  await b.click(".demo button", "Top row");
  check("the picture of 3 by 3 cells answers", await b.seen("That means horizontal."));
  await b.open("/lessons/101/4-new-things");
  await b.click(".demo button", "Draw eight pictures");
  check("eight pictures are drawn", await b.until(`return document.querySelectorAll(".demo .pictures svg").length === 11;`));
  await b.shot("pictures");

  await b.size(480, 850);
  const parts = lessons.flatMap((n) => ["", ...readdirSync(home(n)).filter((f) => /^(\d-.*|practice|debug|projects|evaluation)\.yaml$/.test(f)).map((f) => f.slice(0, -5))].map((p) => `/lessons/${n}${p && `/${p}`}`));
  for (const path of ["/", "/today", "/progress", "/account", "/setup", ...parts]) {
    await b.open(path);
    await b.until(`return document.readyState === "complete" && !/^Loading/m.test(document.querySelector("#main")?.innerText ?? "Loading");`);
    const wide = await b.run(`return document.documentElement.scrollWidth - innerWidth;`);
    check(`no sideways scrolling in a narrow window: ${path}`, wide <= 0, `${wide}px`);
    if (/account|describe/.test(path)) await b.shot(`narrow${path.replaceAll("/", "-")}`);
  }
} catch (e) {
  check("finished", false, String(e));
  await people[0]?.shot("stopped").catch(() => {});
} finally {
  for (const p of people) await p.close().catch(() => {});
  driver.kill();
}
console.log(failures ? `${failures} checks failed` : "All checks passed");
process.exit(failures ? 1 : 0);
