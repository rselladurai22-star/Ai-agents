import { Refused, body, handle, signedIn } from "@/lib/server/http";
import { sync } from "@/lib/server/sync";

export const POST = handle(async (request) => {
  const [account, input] = [await signedIn(), await body(request)];
  // Someone else may have signed in from another tab since this page loaded.
  if (input.account !== account.id) throw new Refused(401, "Sign in again to keep saving to your account.");
  return sync(account.id, input);
});
