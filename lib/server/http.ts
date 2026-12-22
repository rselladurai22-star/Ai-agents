import { cookies } from "next/headers";
import { Refused } from "./refused.ts";
import { type Account, accountFor, renewSession, startSession } from "./auth.ts";

export { Refused };
export { body, handle } from "./request.ts";
const COOKIE = "session";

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
