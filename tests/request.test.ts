// Limits on requests, what reaches the log, and a database server that doesn't answer.
import assert from "node:assert/strict";
import { type Socket, createServer } from "node:net";
import { test } from "node:test";
import { WAIT, db } from "../lib/server/db.ts";
import { MAX_BODY, body, handle } from "../lib/server/request.ts";

const post = (data: unknown, headers = {}) => new Request("http://site.test/api", { method: "POST", headers: { origin: "http://site.test", host: "site.test", ...headers }, body: data as BodyInit, duplex: "half" } as RequestInit);

test("a body without a length is still cut off at the limit", async () => {
  let given = 0;
  const long = new ReadableStream({ pull(c) { if (given >= 20_000_000) return c.close(); given += 1_000_000; c.enqueue(new Uint8Array(1_000_000).fill(32)); } });
  await assert.rejects(body(post(long)), { status: 413 });
  assert.ok(given <= MAX_BODY + 3_000_000, `it read ${given} bytes`);
  assert.deepEqual(await body(post('{"a":1}')), { a: 1 });
  for (const bad of ["[1]", "5", "{"]) await assert.rejects(body(post(bad)), { status: 400 });
});

test("a database error doesn't put the learner's code in the log or the answer", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const failing = handle(async () => { throw Object.assign(new Error("it broke"), { code: "22P05", params: ["my secret code"], detail: "my secret code" }); });
  const answer = await failing(post("{}"));
  const said = JSON.stringify(log.mock.calls.map((c) => c.arguments));
  assert.equal(answer.status, 500);
  assert.match(said, /22P05/);
  assert.ok(!said.includes("secret") && !(await answer.text()).includes("broke"));
});

test("requests from other sites are refused", async () => {
  const ok = handle(async () => ({ ok: true }));
  assert.deepEqual([(await ok(post("{}"))).status, (await ok(post("{}", { origin: "https://evil.example" }))).status], [200, 403]);
});

test("a database server that never answers is given up on", { timeout: 10_000 }, async (t) => {
  let greets = false;
  const sockets: Socket[] = [];
  // Accepts a connection and says nothing. Later it accepts the sign-in too, and then ignores every query.
  const server = createServer((s) => { sockets.push(s); s.on("error", () => {}); if (greets) s.once("data", () => s.write(Buffer.from([82, 0, 0, 0, 8, 0, 0, 0, 0, 90, 0, 0, 0, 5, 73]))); });
  t.after(() => { sockets.forEach((s) => s.destroy()); server.close(); });
  await new Promise<void>((go) => server.listen(0, "127.0.0.1", go));
  process.env.DATABASE_URL = `postgres://a:b@127.0.0.1:${(server.address() as { port: number }).port}/x`;
  assert.deepEqual(WAIT, { connect: 5000, query: 10_000 });
  Object.assign(WAIT, { connect: 200, query: 300 });
  await assert.rejects(db(), /timeout/);
  greets = true;
  await assert.rejects(db(), /timeout/);
});
