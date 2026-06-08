// packages/db/src/schema/iam.ts
import {
  pgTable, uuid, text, timestamp, boolean, jsonb, pgEnum, unique, index,
} from "drizzle-orm/pg-core";

export const userStatus = pgEnum("user_status", ["invited", "active", "suspended"]);

export const tenants = pgTable("tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  settings: jsonb("settings").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const branches = pgTable("branches", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  code: text("code").notNull(),
  address: jsonb("address").$type<Record<string, unknown>>(),
  // geofence for attendance GPS validation
  geofence: jsonb("geofence").$type<{ lat: number; lng: number; radiusMeters: number }>(),
  timezone: text("timezone").default("Asia/Kolkata").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  tenantBranchCode: unique().on(t.tenantId, t.code),
  tenantIdx: index("branches_tenant_idx").on(t.tenantId),
}));

// Mirror of Supabase auth.users for joins + profile data.
// Kept in sync on auth.user creation via a Postgres trigger (see migrations RLS file).
export const users = pgTable("users", {
  id: uuid("id").primaryKey(), // == auth.users.id
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  email: text("email").notNull(),
  fullName: text("full_name").notNull(),
  avatarUrl: text("avatar_url"),
  status: userStatus("status").default("invited").notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  tenantIdx: index("users_tenant_idx").on(t.tenantId),
  emailIdx: index("users_email_idx").on(t.email),
}));

export const roles = pgTable("roles", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  key: text("key").notNull(),            // e.g. "hr_admin", "manager", "employee"
  name: text("name").notNull(),
  isSystem: boolean("is_system").default(false).notNull(),
}, (t) => ({ tenantRoleKey: unique().on(t.tenantId, t.key) }));

export const permissions = pgTable("permissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),   // e.g. "leave.approve", "payroll.run"
  description: text("description"),
});

export const rolePermissions = pgTable("role_permissions", {
  roleId: uuid("role_id").notNull().references(() => roles.id),
  permissionId: uuid("permission_id").notNull().references(() => permissions.id),
}, (t) => ({ pk: unique().on(t.roleId, t.permissionId) }));

export const userRoles = pgTable("user_roles", {
  userId: uuid("user_id").notNull().references(() => users.id),
  roleId: uuid("role_id").notNull().references(() => roles.id),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
}, (t) => ({ pk: unique().on(t.userId, t.roleId) }));
