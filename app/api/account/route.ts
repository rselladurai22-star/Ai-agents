import { checkPassword, cleanName, createAccount, nameGuest, problemWith } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Refused, body, currentAccount, forgetCookie, handle, signIn, signedIn } from "@/lib/server/http";

/** Create an account and sign in. */
export const POST = handle(async (request) => {
  const { name: rawName, password, keep } = await body(request);
  const name = cleanName(rawName);
  const problem = problemWith(name, password);
  if (problem) throw new Refused(400, problem);
  const current = await currentAccount();
  const guest = current?.guest ? current : null;
  const account = guest && keep === true ? await nameGuest(guest, name, password as string) : await createAccount(name, password as string);
  if (!account) throw new Refused(409, "That name is taken. Choose another, or sign in if it is yours.");
  if (guest && guest.id !== account.id) await (await db()).query("delete from users where id = $1", [guest.id]);
  return signIn(request, account);
});

/** Delete the account and everything stored for it. */
export const DELETE = handle(async (request) => {
  const account = await signedIn();
  const { password } = await body(request);
  const result = await checkPassword(account.name, typeof password === "string" ? password.slice(0, 200) : "");
  if (result === "wait") throw new Refused(429, "Too many attempts. Wait 15 minutes and try again.");
  if (result === "wrong") throw new Refused(403, "That password is not right.");
  await (await db()).query("delete from users where id = $1", [account.id]);
  await forgetCookie();
  return { deleted: true };
});
