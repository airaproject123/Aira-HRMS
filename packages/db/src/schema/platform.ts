// packages/db/src/schema/platform.ts
import { pgTable, uuid, text, timestamp, jsonb, boolean, pgEnum, index } from "drizzle-orm/pg-core";
import { tenants, users } from "./iam";

export const wfInstanceStatus = pgEnum("wf_instance_status",
  ["running", "approved", "rejected", "escalated", "cancelled"]);

export const workflows = pgTable("workflows", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  key: text("key").notNull(),               // "leave_approval"
  trigger: text("trigger").notNull(),       // "leave_applied" | "employee_joined" | "payroll_run"
  // definition: ordered steps with approver resolution + escalation SLAs
  definition: jsonb("definition").$type<{
    steps: { id: string; approverRule: Record<string, unknown>; slaHours?: number; escalateTo?: Record<string, unknown> }[];
  }>().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
}, (t) => ({ uq: index("workflow_uq").on(t.tenantId, t.key) }));

export const workflowInstances = pgTable("workflow_instances", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  workflowId: uuid("workflow_id").notNull().references(() => workflows.id),
  entityType: text("entity_type").notNull(),   // "leave_request"
  entityId: uuid("entity_id").notNull(),
  currentStep: text("current_step"),
  status: wfInstanceStatus("status").default("running").notNull(),
  history: jsonb("history").$type<unknown[]>().default([]).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ entityIdx: index("wf_entity_idx").on(t.entityType, t.entityId) }));

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body"),
  payload: jsonb("payload").$type<Record<string, unknown>>(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ userUnread: index("notif_user_unread_idx").on(t.userId, t.readAt) }));

// Immutable: INSERT only. No UPDATE/DELETE policy is ever granted.
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  actorId: uuid("actor_id"),
  action: text("action").notNull(),         // "payroll.lock", "attendance.edit"
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  before: jsonb("before"),
  after: jsonb("after"),
  ip: text("ip"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ entityIdx: index("audit_entity_idx").on(t.entityType, t.entityId, t.createdAt) }));

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  ownerType: text("owner_type").notNull(),  // "employee" | "candidate"
  ownerId: uuid("owner_id").notNull(),
  name: text("name").notNull(),
  storageKey: text("storage_key").notNull(),
  mimeType: text("mime_type"),
  sizeBytes: text("size_bytes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
