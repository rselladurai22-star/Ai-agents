import { cookies } from "next/headers";
import { Refused } from "./refused.ts";
import { type Account, accountFor, renewSession, startSession } from "./auth.ts";

export { Refused };
const COOKIE = "session";
const MAX_BODY = 6_000_000;

/** Wraps a handler: errors become JSON, and details of unexpected ones stay in the log. */
export const handle = (work: (request: Request) => Promise<unknown>) => async (request: Request) => {
  try {
    if (request.method !== "GET") sameSite(request);
    const result = await work(request);
    return result instanceof Response ? result : Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof Refused) return Response.json({ error: e.message }, { status: e.status });
    // The learner left the page while it was still sending. It sends again next time.
    if ((e as NodeJS.ErrnoException).code === "ECONNRESET") return new Response(null, { status: 400 });
    // A database error also carries the learner's code. That stays out of the log.
    const { name, code, message, stack } = e as NodeJS.ErrnoException;
    console.error({ name, code, message, stack });
    return Response.json({ error: "The server had a problem. Your work is still saved in this browser." }, { status: 500 });
  }
};

/** Another website must not be able to act for a signed-in learner. */
function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let from: string | null = null;
  try { from = origin && new URL(origin).host; } catch { /* not a usable origin */ }
  if (from !== host) throw new Refused(403, "This request came from another site.");
}

export async function body(request: Request): Promise<Record<string, unknown>> {
  const tooMuch = () => new Refused(413, "That is too much data at once.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) throw tooMuch();
  // The header can be missing or wrong, so count while reading and stop at the limit.
  const parts: Uint8Array[] = [];
  let size = 0;
  if (request.body) for await (const part of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += part.length;
    if (size > MAX_BODY) throw tooMuch();
    parts.push(part);
  }
  try {
    const value = JSON.parse(Buffer.concat(parts).toString("utf8"));
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* handled below */ }
  throw new Refused(400, "The request was not valid.");
}

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value;
export async function signedIn(): Promise<Account> {
  const account = await currentAccount();
  if (!account) throw new Refused(401, "Sign in again to keep saving to your account.");
  return account;
}
export const currentAccount = async () => accountFor(await sessionToken());
export async function renew(request: Request) {
  const token = (await sessionToken())!;
  await setCookie(request, token, await renewSession(token));
}
export async function signIn(request: Request, account: Account) {
  const { token, maxAge } = await startSession(account);
  await setCookie(request, token, maxAge);
  return { account };
}
async function setCookie(request: Request, token: string, maxAge: number) {
  const secure = (request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol).startsWith("https");
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure, maxAge, path: "/" });
}
export const forgetCookie = async () => { (await cookies()).delete(COOKIE); };
