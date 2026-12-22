import { handle, signedIn } from "@/lib/server/http";
import { everything } from "@/lib/server/sync";

/** Everything stored for this learner, as a file. */
export const GET = handle(async () => new Response(JSON.stringify(await everything((await signedIn()).id), null, 2), {
  headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="my-course-work.json"', "Cache-Control": "no-store" },
}));
