import { checkPassword, cleanName, endSession } from "@/lib/server/auth";
import { Refused, body, forgetCookie, handle, sessionToken, signIn } from "@/lib/server/http";

export const POST = handle(async (request) => {
  const { name, password } = await body(request);
  const result = await checkPassword(cleanName(name).slice(0, 60), typeof password === "string" ? password.slice(0, 200) : "");
  if (result === "wait") throw new Refused(429, "Too many attempts. Wait 15 minutes and try again.");
  if (result === "wrong") throw new Refused(401, "That name and password don't match.");
  return signIn(request, result);
});

export const DELETE = handle(async () => {
  const token = await sessionToken();
  if (token) await endSession(token);
  await forgetCookie();
  return { signedOut: true };
});
