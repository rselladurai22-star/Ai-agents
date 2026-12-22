// Sets a new password for someone who has forgotten theirs. Stop the site first,
// unless it uses DATABASE_URL.   npm run reset-password -- <name>
import { randomBytes } from "node:crypto";
import { cleanName, forgetFailures, hashPassword } from "../lib/server/auth.ts";
import { db } from "../lib/server/db.ts";

const name = cleanName(process.argv[2]);
const password = randomBytes(9).toString("base64url");
const { query } = await db();
const [user] = await query("update users set password = $2 where name = $1 returning id", [name, await hashPassword(password)]);
if (user) {
  await query("delete from sessions where user_id = $1", [user.id]);
  // They have usually tried several passwords by now.
  await forgetFailures(name);
  console.log(`New password for ${name}: ${password}`);
} else console.log(`There is no account named "${name}".`);
process.exit(user ? 0 : 1);
