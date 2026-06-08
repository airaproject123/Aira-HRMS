/**
 * Link employees to their login identity: sets employees.user_id where an
 * employee's email matches a public.users row and user_id is still null.
 * Lets attendance/leave resolve "the current user's employee profile".
 */
import postgres from "postgres";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../../../.env") });
const sql = postgres(process.env.DIRECT_URL ?? process.env.DATABASE_URL, { prepare: false, max: 1, ssl: "require" });

try {
  const rows = await sql`
    update public.employees e
    set user_id = u.id
    from public.users u
    where e.user_id is null
      and e.tenant_id = u.tenant_id
      and lower(e.email) = lower(u.email)
    returning e.employee_code, e.email
  `;
  if (rows.length === 0) console.log("• no unlinked employees matched a user email");
  for (const r of rows) console.log(`• linked ${r.employee_code} (${r.email})`);
} catch (err) {
  console.error("link failed:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 3 });
}
