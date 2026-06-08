/**
 * Seed: default tenant, system roles + permissions, and grants.
 * Idempotent — safe to re-run. Admin *auth* user is created via Supabase Auth
 * (admin.createUser) in the API bootstrap, not here; the users-mirror row then
 * arrives through the on_auth_user_created trigger.
 *
 *   pnpm --filter @airaos/db seed
 */
import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
// Invoked from the package dir (packages/db); the monorepo root .env is two up.
loadEnv({ path: resolve(process.cwd(), "../../.env") });

import { createDb } from "./client";
import { tenants, branches, permissions, roles, rolePermissions, leaveTypes } from "./schema";
import { DEFAULT_TENANT_ID, SYSTEM_PERMISSIONS, SYSTEM_ROLES } from "./constants";
import { eq, and } from "drizzle-orm";

const DEFAULT_LEAVE_TYPES = [
  { name: "Casual Leave", code: "CL", annualQuota: "12", isPaid: "true", carryForward: 0 },
  { name: "Sick Leave", code: "SL", annualQuota: "12", isPaid: "true", carryForward: 0 },
  { name: "Earned Leave", code: "EL", annualQuota: "18", isPaid: "true", carryForward: 12 },
];

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("DIRECT_URL or DATABASE_URL must be set to seed");

async function main() {
  const { db, client } = createDb(url!);
  try {
    console.log("→ seeding default tenant…");
    await db.insert(tenants).values({
      id: DEFAULT_TENANT_ID,
      name: "Airaos Technologies Pvt Ltd",
      slug: "airaos",
    }).onConflictDoNothing();

    await db.insert(branches).values({
      tenantId: DEFAULT_TENANT_ID,
      name: "Head Office",
      code: "HO",
      timezone: "Asia/Kolkata",
    }).onConflictDoNothing();

    console.log("→ seeding permissions…");
    for (const p of SYSTEM_PERMISSIONS) {
      await db.insert(permissions).values(p).onConflictDoNothing();
    }
    const allPerms = await db.select().from(permissions);
    const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

    console.log("→ seeding roles + grants…");
    for (const r of SYSTEM_ROLES) {
      await db.insert(roles).values({
        tenantId: DEFAULT_TENANT_ID,
        key: r.key,
        name: r.name,
        isSystem: true,
      }).onConflictDoNothing();

      const [role] = await db.select().from(roles)
        .where(and(eq(roles.tenantId, DEFAULT_TENANT_ID), eq(roles.key, r.key)));
      if (!role) continue;

      const keys = r.permissions === "*" ? SYSTEM_PERMISSIONS.map((p) => p.key) : r.permissions;
      for (const key of keys) {
        const permissionId = permByKey.get(key);
        if (!permissionId) continue;
        await db.insert(rolePermissions)
          .values({ roleId: role.id, permissionId })
          .onConflictDoNothing();
      }
    }

    console.log("→ seeding default leave types…");
    const existingTypes = await db.select().from(leaveTypes).where(eq(leaveTypes.tenantId, DEFAULT_TENANT_ID));
    if (existingTypes.length === 0) {
      for (const lt of DEFAULT_LEAVE_TYPES) {
        await db.insert(leaveTypes).values({ tenantId: DEFAULT_TENANT_ID, ...lt });
      }
    }

    console.log("✓ seed complete");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
