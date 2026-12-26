// Copies Python (Pyodide) and the course's support files to public/, so the
// browser loads everything from this site and nothing from a third party.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const out = "public/python";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"])
  cpSync(`node_modules/pyodide/${f}`, `${out}/${f}`);
// All in one file, because Python needs them before it can start.
const support = readdirSync("content/support").filter((f) => f.endsWith(".py"));
writeFileSync(`${out}/support.json`, JSON.stringify(Object.fromEntries(support.map((f) => [f, readFileSync(`content/support/${f}`, "utf8")]))));
