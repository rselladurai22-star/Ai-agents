// Copies Python (Pyodide) and the course's support files to public/, so the
// browser loads everything from this site and nothing from a third party.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const out = "public/python";
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/support`, { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"])
  cpSync(`node_modules/pyodide/${f}`, `${out}/${f}`);
const support = readdirSync("content/support").filter((f) => f.endsWith(".py"));
for (const f of support) cpSync(`content/support/${f}`, `${out}/support/${f}`);
writeFileSync(`${out}/support/files.json`, JSON.stringify(support));
