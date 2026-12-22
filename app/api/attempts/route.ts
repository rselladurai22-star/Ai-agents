import { handle, signedIn } from "@/lib/server/http";
import { attemptsAt } from "@/lib/server/sync";

/** Earlier attempts at one task, newest first. */
export const GET = handle(async (request) => ({ attempts: await attemptsAt((await signedIn()).id, (new URL(request.url).searchParams.get("key") ?? "").replaceAll("\0", "")) }));
