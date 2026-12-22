// Runs learner code in a separate thread, so an endless loop can be stopped
// by ending the worker and the page never freezes.
import { loadPyodide } from "/python/pyodide.mjs";

const ready = (async () => {
  const py = await loadPyodide({ indexURL: "/python/" });
  const names = await (await fetch("/python/support/files.json", { cache: "no-cache" })).json();
  py.FS.mkdirTree("/course");
  for (const name of names)
    py.FS.writeFile(`/course/${name}`, await (await fetch(`/python/support/${name}`, { cache: "no-cache" })).text());
  py.runPython("import sys; sys.path.insert(0, '/course'); import harness");
  return py;
})();

ready.then(() => postMessage({ ready: true }), (e) => postMessage({ failed: String(e) }));

onmessage = async ({ data }) => {
  const py = await ready;
  // Always reply. Silence would be reported as an endless loop.
  try {
    const harness = py.globals.get("harness") ?? py.pyimport("harness");
    const json = data.tests == null ? harness.run_code(data.code) : harness.run_tests(data.code, data.tests);
    postMessage({ id: data.id, result: JSON.parse(json) });
  } catch (e) { postMessage({ id: data.id, problem: String(e?.message ?? e).trim().split("\n").at(-1).slice(0, 300) }); }
};
