/**
 * Create the first admin: a Supabase Auth user carrying app_metadata.tenant_id,
 * its public.users mirror row, and the admin role grant. Idempotent.
 *
 *   pnpm --filter @airaos/api exec node scripts/bootstrap-admin.mjs <email> <password> ["Full Name"]
 * or set ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME in the environment.
 */
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../../.env") });

const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001";
const email = process.argv[2] ?? process.env.ADMIN_EMAIL;
const password = process.argv[3] ?? process.env.ADMIN_PASSWORD;
const fullName = process.argv[4] ?? process.env.ADMIN_NAME ?? "Administrator";

if (!email || !password) {
  console.error('Usage: node scripts/bootstrap-admin.mjs <email> <password> ["Full Name"]');
  process.exit(1);
}

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DIRECT_URL, DATABASE_URL } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env");
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const sql = postgres(DIRECT_URL ?? DATABASE_URL, { prepare: false, max: 1, ssl: "require" });

try {
  let userId;
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { tenant_id: DEFAULT_TENANT_ID },
    user_metadata: { full_name: fullName },
  });
  if (created.error) {
    if (/already.*registered|exists|been registered/i.test(created.error.message)) {
      const { data } = await admin.auth.admin.listUsers();
      userId = data.users.find((u) => u.email === email)?.id;
      if (!userId) throw created.error;
      await admin.auth.admin.updateUserById(userId, {
        app_metadata: { tenant_id: DEFAULT_TENANT_ID },
        password,
      });
      console.log("• auth user already existed — reused & tenant claim ensured");
    } else {
      throw created.error;
    }
  } else {
    userId = created.data.user.id;
    console.log("• auth user created");
  }

  await sql`
    insert into public.users (id, tenant_id, email, full_name, status)
    values (${userId}, ${DEFAULT_TENANT_ID}, ${email}, ${fullName}, 'active')
    on conflict (id) do update set email = excluded.email, full_name = excluded.full_name, status = 'active'
  `;
  console.log("• public.users mirror upserted");

  const [role] = await sql`
    select id from public.roles where tenant_id = ${DEFAULT_TENANT_ID} and key = 'admin' limit 1
  `;
  if (!role) throw new Error("admin role not found — run the seed first");
  await sql`
    insert into public.user_roles (user_id, role_id, tenant_id)
    values (${userId}, ${role.id}, ${DEFAULT_TENANT_ID})
    on conflict do nothing
  `;
  console.log("• admin role granted");

  console.log(`\n✓ Admin ready: ${email}`);
} catch (err) {
  console.error("bootstrap failed:", err.message ?? err);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 3 });
}
