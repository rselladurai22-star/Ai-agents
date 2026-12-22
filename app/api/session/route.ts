import { checkPassword, cleanName, createGuest, endSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Refused, body, currentAccount, forgetCookie, handle, renew, sessionToken, signIn } from "@/lib/server/http";
import { moveWork } from "@/lib/server/sync";

/** Who is using this browser, if we know. */
export const GET = handle(async (request) => {
  const account = await currentAccount();
  if (account) await renew(request);
  return { account };
});

/** Starts saving for someone who has not signed in. */
export const PUT = handle(async (request) => {
  const account = await currentAccount();
  return account ? { account } : signIn(request, await createGuest());
});

export const POST = handle(async (request) => {
  const { name, password, keep } = await body(request);
  const result = await checkPassword(cleanName(name).slice(0, 60), typeof password === "string" ? password.slice(0, 200) : "");
  if (result === "wait") throw new Refused(429, "Too many attempts. Wait 15 minutes and try again.");
  if (result === "wrong") throw new Refused(401, "That name and password don't match.");
  const guest = await currentAccount();
  if (guest?.guest) {
    if (keep === true) await moveWork(guest.id, result.id);
    await (await db()).query("delete from users where id = $1", [guest.id]);
  }
  return signIn(request, result);
});

export const DELETE = handle(async () => {
  const token = await sessionToken();
  if (token) await endSession(token);
  await forgetCookie();
  return { signedOut: true };
});
